import { ChangeDetectorRef, Injectable } from '@angular/core';
import { ReportsService } from 'src/app/modules/report/report.service';
import { ReportService } from './report.service';
import { DomSanitizer } from '@angular/platform-browser';
import { DocumentMasterService } from 'src/app/modules/document-master/document-master.service';
import { VehicleRegisterService } from 'src/app/modules/vehicle-register/vehicle-register.service';

import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
import { firstValueFrom, lastValueFrom } from 'rxjs';
import { DocumentService } from 'src/app/modules/document/document.service';
import { Timestamp } from '@angular/fire/firestore';
import { formatDate } from '@angular/common';
import { toArray } from 'lodash';
import * as XLSX from 'xlsx';
@Injectable({
  providedIn: 'root'
})


export class DocumentReportService {

  currentDate = new Date();
  endDate: any = this.currentDate.toISOString().split('T')[0];
  startDate: any = new Date(this.currentDate);
  pdfBlobUrl: any;
  companyDetails: any;
  reportData: any;
  documentScheduleData: any;
  documentMasterData: any;
  vehicleMasterData: any;
  vehicleTypeMaster: any;
  vehicleMakes: any;
  vehicleModels: any;
  summary: any = [];
  documentDetails: any = [];
  keyInsights: any = [];
  selectedDate: any;
  documentRenewalData: any;
  documentType: any = [];
  forecastOfFutureCosts: any = [];
  keymetrics: any = [];
  timeframe: any;
  documentDetailsByDocumentType: any = [];
  documentDetailsByDocumentName: any = [];
  documentRenewalFreAnlysisDataAsPerDateRange: any = [];
  constructor(
    public reportNewService: ReportsService,
    public sharedReportService: ReportService,
    private documentMasterService: DocumentMasterService,
    private vehicleRegisterService: VehicleRegisterService,
    private vehicleTypeMasterService: VehicleTypeMasterService,
    private documentService: DocumentService,
  ) {
    this.Initialize();

  }

  async Initialize() {
    try {
      const [documentSchedule, documentMaster, vehicleMaster, vehicleTypeMaster, vehicleMakes, vehicleModels, documentRenewal, documentType
      ] =
        await Promise.all([
          // firstValueFrom(this.reportNewService.getdocumentScheduleDataAsPerDateRange(this.startDate,this.endDate)),
          firstValueFrom(this.reportNewService['getdocumentScheduleData']()),
          firstValueFrom(this.documentMasterService.getAllDocumentMaster()),
          firstValueFrom(this.vehicleRegisterService.getAllVehicleMaster()),
          firstValueFrom(this.vehicleTypeMasterService.vehicleTypeMaster$),
          firstValueFrom(this.vehicleTypeMasterService.vehicleMakes$),
          firstValueFrom(this.vehicleTypeMasterService.vehicleModels$),
          firstValueFrom(this.documentService.getAllDocumentRenewals()),
          firstValueFrom(this.documentMasterService.getAllDocumentTypes()),



        ]);
      this.vehicleMasterData = vehicleMaster;
      this.documentScheduleData = documentSchedule;
      this.documentMasterData = documentMaster;
      this.vehicleTypeMaster = vehicleTypeMaster;
      this.vehicleMakes = vehicleMakes;
      this.vehicleModels = vehicleModels;
      this.documentRenewalData = documentRenewal;
      this.documentType = documentType;

    } catch (error) {
      console.error('Error during initialization:', error);
    }
  }
  //document Expiration Report Start//
  getExpiredAndPendingDocuments(documentScheduleData: any, startDate: any, endDate: any) {
    const currentDate = new Date();
    let documentScheduleDataForExpiredAndPending: any = [];
    documentScheduleDataForExpiredAndPending = documentScheduleData.filter((x: any) => {
      const nextRenewal = x?.nextRenewal instanceof Timestamp ? x?.nextRenewal?.toDate() : x?.nextRenewal;
      const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
      const startDateOnly = new Date(startDate?.setHours(0, 0, 0, 0));
      const endDateOnly = new Date(endDate?.setHours(0, 0, 0, 0));
      const currentDateOnly = new Date(currentDate.setHours(0, 0, 0, 0));
      const isExpired = nextRenewalOnly && nextRenewalOnly <= currentDateOnly;// get all pending documents 
      const isPending = nextRenewalOnly && nextRenewalOnly >= currentDateOnly && nextRenewal <= endDateOnly;
      return isExpired || isPending;
    })
      .sort((a: any, b: any) => {
        const dateA = a.nextRenewal instanceof Timestamp ? a?.nextRenewal?.toDate() : a?.nextRenewal;
        const dateB = b.nextRenewal instanceof Timestamp ? b?.nextRenewal?.toDate() : b?.nextRenewal;
        // Sort by receiptDate in descending order
        if (dateA > dateB) {
          return -1;
        }
        if (dateA < dateB) {
          return 1;
        }
        return 0;
      });
    console.log("getDocAsPerDateRange", documentScheduleDataForExpiredAndPending);
    return documentScheduleDataForExpiredAndPending;

  }

  //doumentSchedule data for expired and upcoming expired documents
  getDocumentExpiryReportData(startDate: any, endDate: any) {
    let DocumetScheduleDateFiltered = this.getExpiredAndPendingDocuments(this.documentScheduleData, startDate, endDate);
    const currentDate = new Date();
    const startDateOnly = new Date(startDate.setHours(0, 0, 0, 0));
    const endDateOnly = new Date(endDate.setHours(0, 0, 0, 0));
    const currentDateOnly = new Date(currentDate.setHours(0, 0, 0, 0));
    let expiredPending = { within30Days: 0, within60Days: 0, within90Days: 0, within07Days: 0 };
    let totalDocument = 0;
    let expired = 0; let criticalExpired = 0; let upcomingExpired = 0; let actionStatus = ''; let renewalPending = 0;
    let make = ''; let model = ''; let makemodel = ''; let nextRenewal: any = ''; let remainingDaysToExpired: any = '';
    let actionRequired = '';
    let documentNumber = '';
    let nodatafount = 0;
    let sortDocumentExpiryReportDetails: any = [];
    //filterData form DocumentSchedule
    const documentDetails = DocumetScheduleDateFiltered.map((data: any) => {
      const vehicleData = this.vehicleMasterData.find((vehicle: any) => vehicle.id === data.vehicleId && vehicle.status === 'Active') ?? '';
      const documentMaster = this.documentMasterData.find((document: any) => document.id === data.docMasterId) ?? '';
      //check if vehicle and documentmaster data available then only proceed 
      if (!vehicleData || !documentMaster || !data.nextRenewal) {
        nodatafount++;
        return;
      }
      //check if any renewal data for that document for same vehicle
      if (this.documentRenewalData) {
        const documentRenewalDataForDocumentAndVehicle = this.documentRenewalData.filter((res: any) => res.vehicleId === data.vehicleId && res.docMasterId === data.docMasterId)
        if (documentRenewalDataForDocumentAndVehicle) {
          documentNumber = documentRenewalDataForDocumentAndVehicle[documentRenewalDataForDocumentAndVehicle.length - 1]?.receiptNumber;
        }
      }
      //create table rows data
      const vehicleNo = vehicleData.numberPlate ?? ''
      make = this.vehicleMakes.find((vehicleMake: any) => vehicleMake.id === vehicleData.makeListId)?.value ?? ''
      model = this.vehicleModels.find((vehicleModel: any) => vehicleModel.id === vehicleData.modelListId)?.value ?? '';
      if (make && model) {
        makemodel = `${make}-${model}`;
      }

      const documeType = this.documentType.find((type: any) => type.id === data.type)?.value ?? '';
      if (data.nextRenewal) {
        totalDocument++; // Total document count  
        const nextRenewalDate = data?.nextRenewal instanceof Timestamp ? data?.nextRenewal?.toDate() : data?.nextRenewal;
        const nextRenewalOnly = new Date(nextRenewalDate.setHours(0, 0, 0, 0)); // Set to 00:00:00 to compare dates     
        const daysDiff = Math.floor((nextRenewalOnly.getTime() - currentDateOnly.getTime()) / (1000 * 3600 * 24));
        nextRenewal = new Date((data.nextRenewal as Timestamp).toDate()).toLocaleDateString('en-GB');
        remainingDaysToExpired = daysDiff;//remaning days To expired 

        if (nextRenewalOnly && nextRenewalOnly >= currentDateOnly) {//  && nextRenewal <= futureDate) {
          if (daysDiff >= 0 && daysDiff <= 7) {
            actionRequired = 'Immediate Renewal'; //pending for expired less  7 days
          } else if (daysDiff > 7 && daysDiff <= 30) {
            actionRequired = 'Upcoming Expiration'; //pending for expired greater than or equal to 7 days
          } else if(daysDiff > 30 ) {
            actionRequired = 'Renewal Pending'; //pending for expired greater than or equal to 7 days
          } 
        }
        ///get expired documents
        if (nextRenewalOnly && nextRenewalOnly < currentDateOnly) { //&& nextRenewal >= pastDate) {
          actionRequired = 'Critical Expirations'; //expired documents
        }
        ///get upcoming renewal and pending for expiration
        if (nextRenewalOnly && nextRenewalOnly >= currentDateOnly) {
          const daysDiff = Math.floor((nextRenewalOnly.getTime() - currentDateOnly.getTime()) / (1000 * 3600 * 24));
          if (daysDiff >= 0 && daysDiff <= 7) {
            expiredPending.within90Days++ ;
            expiredPending.within60Days++ ; 
            expiredPending.within30Days++; 
            expiredPending.within07Days++;// get pending to expired documents count within 30 days
            expired++; // get pending to expired documents count less that  7 days
          }
          else if (daysDiff > 7 && daysDiff <= 30) {
            expiredPending.within90Days++ ;
            expiredPending.within60Days++ ; 
            expiredPending.within30Days++;// get pending to expired documents count within 30 days
            upcomingExpired++;// get pending to expired documents count between 7 to 30 days
          }
          else if (daysDiff > 30 && daysDiff <= 60) {
            expiredPending.within90Days++ ;
            expiredPending.within60Days++;
            renewalPending++;// get pending to expired documents count within 60 days
          } else if (daysDiff >= 61 && daysDiff <= 90) {
            expiredPending.within90Days++ ; 
            renewalPending++; // get pending to expired documents count within 90 days
          }
        }
        ///get expired documents
        if (nextRenewalOnly && nextRenewalOnly < currentDateOnly) {
          criticalExpired++;// get expired documents count where nextRenewalDate is less that current date

        }

      }

      //return all the rows data
      return {
        vehicleNo: vehicleNo,
        makemodel: makemodel,
        documentType: documeType,
        documentName: documentMaster?.title ?? '',
        documentNumber: documentNumber,
        estimatedCost: data.renewalCost != null ? data.renewalCost : 0,
        expiryDate: nextRenewal,
        daystoExpiry: remainingDaysToExpired,
        actionRequired: actionRequired,
        documentScheduleId: data.id
      };
    }).filter((item: any) => item !== null && item !== undefined);// if any row is undefined then removed that row
    // if (documentDetails) {
    //   sortDocumentExpiryReportDetails = documentDetails.sort((a:any,b:any)=>a.daystoExpiry-b.daystoExpiry);   
    // }
    // console.log("No data found", nodatafount);
    return {
      documentDetails: documentDetails?.sort((a: any, b: any) => a?.daystoExpiry - b?.daystoExpiry) ?? [],
      summary: {
        totalDocument,
        expiredPending,
        expired
      },
      keyInsights: {
        expired,
        criticalExpired,
        upcomingExpired,
        renewalPending
      }
    };
  }
  //document Expiration Report END//

  //document renewal cost analysis start//

  getmonthyear(receiptDate: any): string {
    let date = new Date((receiptDate as Timestamp).toDate());
    return formatDate(date, 'MMMM-yyyy', 'en-US')
  }

  parseMonthYear(monthYear: any) {
    const [month, year] = monthYear.split('-');
    const monthIndex = new Date(Date.parse(month + " 1, 2021")).getMonth(); // Convert month name to index
    return new Date(year, monthIndex).getTime(); // Create Date object using the year and month index
  }

  async getDocumentRenewalCostAnalysisDataReport() {
    const DocumentRenewalCostAnalysisData: any = [];
    this.keymetrics = this.getKeyMatricsData();
    console.log("this.keymetrics", this.keymetrics);

    if (this.keymetrics) {
      this.keymetrics.sort((a: any, b: any) => this.parseMonthYear(a.monthyear) - this.parseMonthYear(b.monthyear));
    }
    const forecastOfFutureCosts = await this.getforecastOfFutureCosts();
    console.log("forecastOfFutureCosts", forecastOfFutureCosts);

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    // Get current month and year
    const today = new Date();
    const currentMonthIndex = today.getMonth() + 1; // 0 = Jan
    const currentYear = today.getFullYear();

    // Build target list of "Month-YYYY" for the next 12 months
    const targetMonthYears: string[] = [];

    for (let i = 0; i < 12; i++) {
      const date = new Date(currentYear, currentMonthIndex + i, 1); // Handles year rollover
      const monthYearStr = `${monthNames[date.getMonth()]}-${date.getFullYear()}`;
      targetMonthYears.push(monthYearStr);
    }

    // ✅ Apply filter on forecastOfFutureCosts
    const filteredForecast = forecastOfFutureCosts.filter(item =>
      targetMonthYears.includes(item.monthyear)
    );

    console.log("Filtered 12-month forecast:", filteredForecast);


    if (filteredForecast.length > 0) {
      this.forecastOfFutureCosts = filteredForecast.filter(res => res.projectedRenewalCosts != 0);
      this.forecastOfFutureCosts.sort((a: any, b: any) => this.parseMonthYear(a.monthyear) - this.parseMonthYear(b.monthyear));
    }
    console.log("this.forecastOfFutureCosts",this.forecastOfFutureCosts);  
    return {
      keymetrics: this.keymetrics,
      forecastOfFutureCosts: this.forecastOfFutureCosts
    };

  }

  getKeyMatricsData() {
    if (!Array.isArray(this.documentRenewalData)) {
      console.warn('documentRenewalData is not an array:', this.documentRenewalData);
      return [];
    }
    let monthlyCost: { [key: string]: number } = {};
    let monthlyDocumentCount: { [key: string]: number } = {};
    let categoryCost: { [key: string]: { [key: string]: number } } = {};
    let month = '', year = '', totalRenewalCosts = 0, highestCostCategory = 0, highestCategory = '', averageCostForRenewal = 0;
    let earliestDate: Date | null = null;
    let latestDate: Date | null = null;
    this.documentRenewalData.forEach((data: any) => {
      const vehicleData = this.vehicleMasterData.find((vehicle: any) => vehicle.id === data.vehicleId && vehicle.status === 'Active' && (vehicle.ownershipType === 'OWNED' || vehicle.ownershipType === 'ATTACHED')) ?? '';
      const documentMaster = this.documentMasterData.find((document: any) => document.id === data.docMasterId) ?? '';
      if (vehicleData === '' || documentMaster === '') {
        return;
      }
      if (!data.receiptDate) {
        return;
      }
      const documentType = this.documentType.find((type: any) => type.id === data.type)?.value ?? data.type ?? ''
      const monthYear = this.getmonthyear(data.receiptDate);
      console.log("monthYear", monthYear)
      monthlyCost[monthYear] = (monthlyCost[monthYear] || 0) + data.renewalCost;
      console.log("monthlyCost", monthlyCost)
      monthlyDocumentCount[monthYear] = (monthlyDocumentCount[monthYear] || 0) + 1;
      console.log("monthlyDocumentCount", monthlyDocumentCount)
      if (!categoryCost[documentType]) {
        categoryCost[documentType] = {};
      }

      categoryCost[documentType][monthYear] = (categoryCost[documentType][monthYear] || 0) + data.renewalCost;
      console.log("categoryCost", categoryCost)
      // const [monthStr, yearStr] = monthYear.split('-');
      // const currentDate = new Date(Number(yearStr), Number(monthStr) - 1);

      // if (!earliestDate || currentDate < earliestDate) {
      //   earliestDate = currentDate;
      // }
      // if (!latestDate || currentDate > latestDate) {
      //   latestDate = currentDate;
      // }  

    })
    //   let timeFrame: string = '';
    //   if (earliestDate && latestDate) {
    //     const startMonth = (earliestDate as Date).toLocaleString('default', { month: 'long' });
    //     const startYear = (earliestDate as Date).getFullYear();
    //     const endMonth = (latestDate as Date).toLocaleString('default', { month: 'long' });
    //     const endYear = (latestDate as Date).getFullYear();
    // timeFrame=`${startMonth} ${startYear} - ${endMonth} ${endYear}`;
    //     if (timeFrame) {
    //       this.timeframe = `${startMonth} ${startYear} - ${endMonth} ${endYear}`;
    //     }

    //   }

    console.log("monthlyCost--1", monthlyCost)
    console.log("categoryCost--1", categoryCost)


    return Object.keys(monthlyCost).map(month => {
      const totalCost = monthlyCost[month];
      totalRenewalCosts = totalCost;
      const totalDocument = monthlyDocumentCount[month];
      averageCostForRenewal = totalDocument > 0 ? totalCost / totalDocument : 0;


      //return all the rows data
      return {
        monthyear: month,
        totalRenewalCosts: totalRenewalCosts,
        averageCostperRenewal: averageCostForRenewal,
        highestCategory: this.getCategory(categoryCost, month, 'category'),
        highestCostCategory: this.getCategory(categoryCost, month, 'amount')
      }
    })



    // .filter((item: any) => item !== null && item !== undefined);
  }


  getCategory(categoryCost: any, month: any, type: any) {
    let highestCostCategory = 0, highestCategory = ''; let value: any
    for (const category in categoryCost) {
      const categoryTotalCost = categoryCost[category][month] || 0;
      if (categoryTotalCost > highestCostCategory) {
        highestCostCategory = categoryTotalCost;
        highestCategory = category;

      }
    }
    if (type === 'amount') {
      value = highestCostCategory
    }
    else {
      value = highestCategory
    }
    return value;
  }
  getforecastOfFutureCosts() {
    let monthlyCost: { [key: string]: number } = {};
    let monthlyDocumentCount: { [key: string]: number } = {};
    let categoryCost: { [key: string]: { [key: string]: number } } = {};
    let projectedRenewalCosts = 0;
    let renewalCost = 0;

    console.log("this.documentScheduleData", this.documentScheduleData);

    this.documentScheduleData.forEach((data: any) => {
      const vehicleData = this.vehicleMasterData.find((vehicle: any) => vehicle.id === data.vehicleId && vehicle.status === 'Active' && (vehicle.ownershipType === 'OWNED' || vehicle.ownershipType === 'ATTACHED')) ?? '';
      console.log("vehicleData", vehicleData);
      const documentMaster = this.documentMasterData.find((document: any) => document.id === data.docMasterId) ?? '';
      console.log("documentMaster", documentMaster);
      if (vehicleData === '' || documentMaster === '') {
        return;
      }
      if (this.documentRenewalData) {
        const documentRenewalDataForDocumentAndVehicle = this.documentRenewalData.filter((res: any) => this.getVehicleType(res.vehicleId) === this.getVehicleType(data.vehicleId) && res.docMasterId === data.docMasterId)
        console.log("documentRenewalDataForDocumentAndVehicle", documentRenewalDataForDocumentAndVehicle);
        if (documentRenewalDataForDocumentAndVehicle.length > 0) {
          const latestDocumet = documentRenewalDataForDocumentAndVehicle.sort(((a: any, b: any) => a.lastRenewal - b.lastRenewal))[0];
          console.log("latestDocumet", latestDocumet);
          if (latestDocumet.renewalCost) {
            renewalCost = latestDocumet?.renewalCost;
          }
        }
        else {
          renewalCost = 0;
        }

      }

      // else{
      //   renewalCost=data.renewalCost;
      // }
      // } 
      // else{
      //   renewalCost=data.renewalCost;
      // } 

      const monthYear = this.getmonthyear(data.nextRenewal);
      console.log("monthYear", monthYear);
      monthlyCost[monthYear] = (monthlyCost[monthYear] || 0) + renewalCost;

    })

    console.log("monthlyCost", monthlyCost);

    return Object.keys(monthlyCost).map(month => {
      const totalCost = monthlyCost[month];
      projectedRenewalCosts = totalCost;

      //return all the rows data
      return {
        monthyear: month,
        projectedRenewalCosts: projectedRenewalCosts

      }
    })

  }


  // getVehicleType(vehicleId: any) {
  //   const vehicleData = this.vehicleMasterData.find((vehicle: any) => vehicle.id === vehicleId)
  //   let category = this.vehicleTypeMaster.find((x: any) => x.id == vehicleData.vehicleTypeMaster)
  //   // console.log("category type", category.categoryId);
  //   return category.categoryId;
  // }
  getVehicleType(vehicleId: any) {
    if (!vehicleId) return '-';
  
    if (!this.vehicleMasterData || !this.vehicleTypeMaster) {
      return '-';
    }
  
    const vehicleData = this.vehicleMasterData.find(
      (vehicle: any) => vehicle.id === vehicleId
    );
  
    if (!vehicleData?.vehicleTypeMaster) {
      return '-';
    }
  
    const category = this.vehicleTypeMaster.find(
      (x: any) => x.id === vehicleData.vehicleTypeMaster
    );
  
    return category?.categoryId ?? '-';
  }
  
  getFinancialYear(): string {
    let currentDate: Date = new Date()
    const year = currentDate.getFullYear();
    const startYear = currentDate.getMonth() < 3 ? year - 1 : year; // Starts from April
    const endYear = startYear + 1;
    return `${startYear}-${endYear}`;
  }

  //document renewal cost analysis end//
  //Renewal Frequency Analysis Report  start//

  getRenewalFreqAnlyReportAsPerDateRange(startDate: any, endDate: any) {
    const currentDate = new Date();
    let documentRenewalDateAsPerDateRange: any = [];
    documentRenewalDateAsPerDateRange = this.documentRenewalData?.filter((x: any) => {
      const receiptDate = x?.receiptDate instanceof Timestamp ? x?.receiptDate?.toDate() : x?.receiptDate;
      const receiptDateOnly = new Date(receiptDate?.setHours(0, 0, 0, 0));
      const startDateOnly = new Date(startDate?.setHours(0, 0, 0, 0));
      const endDateOnly = new Date(endDate?.setHours(0, 0, 0, 0));
      const currentDateOnly = new Date(currentDate.setHours(0, 0, 0, 0));
      const inDateRange = receiptDateOnly && receiptDateOnly >= startDateOnly && receiptDateOnly <= endDateOnly
      const vehicleId = x?.vehicleId;
      const matchingVehicle = this.vehicleMasterData.find(
        (x: any) => x.id === vehicleId
      );
      return inDateRange && (matchingVehicle.ownershipType === 'OWNED' || matchingVehicle.ownershipType === 'ATTACHED');
    })
      .sort((a: any, b: any) => {
        const dateA = a.receiptDate instanceof Timestamp ? a?.receiptDate?.toDate() : a?.receiptDate;
        const dateB = b.receiptDate instanceof Timestamp ? b?.receiptDate?.toDate() : b?.receiptDate;
        // Sort by receiptDate in descending order
        if (dateA > dateB) {
          return -1;
        }
        if (dateA < dateB) {
          return 1;
        }
        return 0;
      });
    console.log("getDocAsPerDateRange", documentRenewalDateAsPerDateRange);
    return documentRenewalDateAsPerDateRange;

  }


  async getDocumentRenewalFrequencyAnlysisReportData(startDate: any, endDate: any) {
    const DocumentRenewalFrequencyAnlysisReportData: any = [];
    const res = await this.getRenewalFreqAnlyReportAsPerDateRange(startDate, endDate);
    console.log("getRenewalFreqAnlyReportAsPerDateRange", res);
    if (res) {
      const { typeSummary, docMasterIdSummary, overallSummary } = await this.getRenewalFrequencyAnalysisData(res);
      console.log("typeSummary", typeSummary);
      console.log("docMasterIdSummary", docMasterIdSummary);
      console.log("overallSummary", overallSummary);
      this.summary = overallSummary;
      this.documentDetailsByDocumentType = typeSummary;
      this.documentDetailsByDocumentName = docMasterIdSummary;
      //  DocumentRenewalFrequencyAnlysisReportData.push({
      //   summary: this.summary,
      //   documentDetailsByDocumentType: this.documentDetailsByDocumentType,
      //   documentDetailsByDocumentName: this.documentDetailsByDocumentName     

      // })
    }



    return {
      summary: this.summary,
      documentDetailsByDocumentType: this.documentDetailsByDocumentType,
      documentDetailsByDocumentName: this.documentDetailsByDocumentName
    }

  }






  getRenewalFrequencyAnalysisData(data: any): { typeSummary: any[], docMasterIdSummary: any[], overallSummary: any } {
    // Initialize objects to store the grouped data
    const groupedByType: { [key: string]: any[] } = {};
    const groupedByDocMasterId: { [key: string]: any[] } = {};
    //overallSummary
    let totalDocumentsCount = 0;
    let mostFrequentlyRenewedType = '';
    let maxRenewalCount = 0;
    let totalOverdueRenewals = 0;
    let summaryRenewalFrequencies: number[] = [];
    console.log(this.documentRenewalData);
    data.sort((a: any, b: any) => new Date(a.validityPeriodFromDate).getTime() - new Date(b.validityPeriodFromDate).getTime());

    data.forEach((record: any, index: any) => {
      const documentType = this.getDocumentType(record.type);
      console.log(record.type);
      // Group by type
      if (!groupedByType[documentType]) {
        groupedByType[documentType] = [];
      }
      groupedByType[documentType].push(record);

      // Group by document
      if (!groupedByDocMasterId[record.docMasterId]) {
        groupedByDocMasterId[record.docMasterId] = [];
      }
      groupedByDocMasterId[record.docMasterId].push(record);

      // Update the overall summary
      totalDocumentsCount++;//total documents 
      //check  total overdue documents
      if (index > 0) {
        const previousRecord = data[index - 1];
        const createDateDiff = this.dateDiffInDays(previousRecord.validityPeriodFromDate, record.validityPeriodFromDate);
        summaryRenewalFrequencies.push(createDateDiff);
        let datediff = this.dateDiffInDays(record.validityPeriodFromDate, previousRecord.validityPeriodToDate);
        let renewalFrequency = this.documentMasterData.find((doc: any) => doc.id === record.docMasterId)?.renewalFrequency ?? 0
        if (datediff > renewalFrequency) {
          totalOverdueRenewals++;
        }
      }

    });
    //show  average renewa in days ,months,year
    // const formatRenewalFrequency = (days: number): string => {
    //   if (days > 365) {
    //     const years = Math.round(days / 365);
    //     return `${years} year${years > 1 ? 's' : ''}`;
    //   } else if (days > 30) {
    //     const months = Math.round(days / 30);
    //     return `${months} month${months > 1 ? 's' : ''}`;
    //   } else {
    //     return `${Math.round(days)} day${Math.round(days) > 1 ? 's' : ''}`;
    //   }
    // };
    // const formatRenewalFrequency = (days: number): string => {
    //   if (days > 365) {
    //     const years = Math.round(days / 365);
    //     return `${years} year${years > 1 ? 's' : ''}`;
    //   } else if (days > 30) {
    //     const months = Math.round(days / 30);
    //     return `${months} month${months > 1 ? 's' : ''}`;
    //   } else {
    //     return `${Math.round(days)} day${Math.round(days) > 1 ? 's' : ''}`;
    //   }
    // };
    const formatRenewalFrequency = (days: number): string => {
      if (!days || days <= 0) return '-';
    
      const totalDays = Math.floor(days);
    
      return `${totalDays} day${totalDays > 1 ? 's' : ''}`;
    };    
    
    
    // Function to calculate the summary for a group
    const calculateTypeSummary = (records: any[]): any => {
      let totalCount = records.length;
      let typeWiseTotalRenewals = totalCount;
      let typeWiseRenewalFrequencies: number[] = [];
      let mostRecentRenewalDate = '';
      let overdueRenewals = 0;
      let documentCount = 0;

      // console.log("records", records);



      // Sort records by 'createDate'
      records.sort((a: any, b: any) => new Date(a.validityPeriodFromDate).getTime() - new Date(b.validityPeriodFromDate).getTime());

      records.forEach((record, index) => {
        let validityPeriodFromDate = record.validityPeriodFromDate instanceof Timestamp ? record.validityPeriodFromDate.toDate() : record.validityPeriodFromDate;
        // console.log("record", record, validityPeriodFromDate);
        // console.log("index", index);

        // // Calculate renewal frequency (difference in days)
        // const frequency = this.dateDiffInDays(record.validityPeriodFromDate, record.validityPeriodToDate);
        // renewalFrequencies.push(frequency);

        // Find the most recent renewal date
        if (!mostRecentRenewalDate || new Date(record.receiptDate) > new Date(mostRecentRenewalDate)) {
          mostRecentRenewalDate = new Date((record.receiptDate as Timestamp).toDate()).toLocaleDateString('en-GB');
        }

        // // Count overdue renewals
        // if (new Date(record.validityPeriodToDate) < new Date()) {
        //   overdueRenewals++;
        // }

        // Count the documents (if any document exists)
        if (record.document && record.document.length) {
          documentCount += record.document.length;
        }

        // Calculate createDate difference between consecutive records
        if (index > 0) {
          const previousRecord = records[index - 1];
          let validityPeriodFromDate = previousRecord.validityPeriodFromDate instanceof Timestamp ? previousRecord.validityPeriodFromDate.toDate() : previousRecord.validityPeriodFromDate;
          // console.log("previousRecord", previousRecord, validityPeriodFromDate);
          const createDateDiff = this.dateDiffInDays(previousRecord.validityPeriodFromDate, record.validityPeriodFromDate);
          // console.log("createDateDiff", createDateDiff);
          // console.log("this.documentMasterData", this.documentMasterData);
          typeWiseRenewalFrequencies.push(createDateDiff);
          // let datediff = this.dateDiffInDays(record.validityPeriodFromDate, previousRecord.validityPeriodToDate);
          const datediff = this.dateDiffInDays(previousRecord.validityPeriodFromDate, record.validityPeriodFromDate);
          // console.log("datediff", datediff)
          let renewalFrequency = this.documentMasterData.find((doc: any) => doc.id === record.docMasterId)?.renewalFrequency ?? 0
          if (datediff > renewalFrequency) {
            overdueRenewals++;
          }
        }
      });

      // // Calculate the average renewal frequency (days)
      // const averageRenewalFrequency = renewalFrequencies.length
      //   ? renewalFrequencies.reduce((sum, freq) => sum + freq, 0) / renewalFrequencies.length
      //   : 0;

      // Calculate the average createDate difference (days)

      // console.log("typeWiseRenewalFrequencies", typeWiseRenewalFrequencies)
      // console.log("totalCount", totalCount)

      const averageRenewalFrequency = totalCount
        ? typeWiseRenewalFrequencies.reduce((sum, diff) => sum + diff, 0) / totalCount
        : 0;
      // console.log("averageRenewalFrequency", averageRenewalFrequency);

      const formattedRenewalFrequency = formatRenewalFrequency(averageRenewalFrequency);
      // console.log("formattedRenewalFrequency", formattedRenewalFrequency);
      // Return the type summary
      return {
        documentType: this.getDocumentType(records[0].type),
        totalRenewalsCount: typeWiseTotalRenewals,
        averageRenewalFrequency: formattedRenewalFrequency,
        recentRenewalDate: mostRecentRenewalDate,
        overdueRenewalsCount: overdueRenewals
      };
    };

    const calculateDocMasterIdSummary = (records: any[]): any => {
      let nextRenewalDueObj: Date | null = null;
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const totalCount = records.length;
      const doumentWiseTotalRenewals = totalCount;

      let lastRenewalDate = '';
      let nextRenewalDue = '';
      const documentWiseRenewalFrequencies: number[] = [];
      records.sort((a: any, b: any) => {
        const dateA =
          a.receiptDate instanceof Timestamp
            ? a.receiptDate.toDate()
            : new Date(a.receiptDate);
      
        const dateB =
          b.receiptDate instanceof Timestamp
            ? b.receiptDate.toDate()
            : new Date(b.receiptDate);
      
        return dateA.getTime() - dateB.getTime(); // OLDEST first
      });
      
      records.forEach((record, index) => {
        const receiptDate: Date =record.receiptDate instanceof Timestamp? 
        record.receiptDate.toDate(): new Date(record.receiptDate);


        // Find the most recent renewal date (last renewal)
        if (index === 0) {
          const receiptDate: Date =
            record.receiptDate instanceof Timestamp
              ? record.receiptDate.toDate()
              : new Date(record.receiptDate);
        
          lastRenewalDate = receiptDate.toLocaleDateString('en-GB');
        }
        

            const validityToDate: Date =
        record.validityPeriodToDate instanceof Timestamp
          ? record.validityPeriodToDate.toDate()
          : new Date(record.validityPeriodToDate);

      // pick the LATEST expiry date
      if (!nextRenewalDueObj || validityToDate > nextRenewalDueObj) {
        nextRenewalDueObj = validityToDate;
      }


        // Calculate createDate difference between consecutive records
        if (index > 0) {
          const prevReceiptDate =
            records[index - 1].receiptDate instanceof Timestamp
              ? records[index - 1].receiptDate.toDate()
              : new Date(records[index - 1].receiptDate);
        
          const currReceiptDate =
            record.receiptDate instanceof Timestamp
              ? record.receiptDate.toDate()
              : new Date(record.receiptDate);
        
          const diffDays = Math.abs(
            Math.floor(
              (currReceiptDate.getTime() - prevReceiptDate.getTime()) /
              (1000 * 60 * 60 * 24)
            )
          );
        
          documentWiseRenewalFrequencies.push(diffDays);
        }
        
      });
      console.log('records count:', records.length);
      console.log('documentWiseRenewalFrequencies:', documentWiseRenewalFrequencies);

      nextRenewalDue = nextRenewalDueObj? (nextRenewalDueObj as Date).toLocaleDateString('en-GB'): '-';

      // Calculate the average renewal frequency (days)
      let frequencyDays = 0;

      if (records.length > 0 && totalCount > 0 && nextRenewalDueObj) {
        const startDate: Date =
          records[0].validityPeriodFromDate instanceof Timestamp
            ? records[0].validityPeriodFromDate.toDate()
            : new Date(records[0].validityPeriodFromDate);

        const endDate: Date = nextRenewalDueObj;

        const diffMs = endDate.getTime() - startDate.getTime();
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        frequencyDays = Math.round(diffDays / totalCount);
      }

      const formattedRenewalFrequency =
        frequencyDays > 0 ? `${frequencyDays} days` : '-';

      // Return the docMasterId summary
      return {
        documentName: this.getDocumentNameByID(records[0].docMasterId), // Assuming 'documentName' exists on the record
        documentType: this.getDocumentType(records[0].type),
        totalRenewalsCount: doumentWiseTotalRenewals,
        lastRenewalDate: lastRenewalDate,
        nextRenewalDate: nextRenewalDue,
        frequency: formattedRenewalFrequency,
      };
    };

    // Create summaries for each type and docMasterId group as arrays
    const typeSummary: any[] = [];
    const docMasterIdSummary: any[] = [];


    console.log("groupedByType", groupedByType);

    // Process grouped data for type
    Object.keys(groupedByType).forEach(type => {
      // console.log("type", type);
      // console.log("groupedByType[type]", groupedByType[type]);
      typeSummary.push(calculateTypeSummary(groupedByType[type]));
      const renewalCount = groupedByType[type].length;
      if (renewalCount > maxRenewalCount) {
        // mostFrequentlyRenewedType = type;
        maxRenewalCount = renewalCount;
      }
    });

    // Process grouped data for docMasterId
    Object.keys(groupedByDocMasterId).forEach(docMasterId => {
      docMasterIdSummary.push(calculateDocMasterIdSummary(groupedByDocMasterId[docMasterId]));
    });

    // console.log("docMasterIdSummary", docMasterIdSummary);

    const mostFrequentlyRenewedTypeData = docMasterIdSummary.reduce((maxObj, currentObj) => {
      return currentObj.totalRenewalsCount > maxObj.totalRenewalsCount ? currentObj : maxObj;
    });

    const mostFrequentTypeObj = typeSummary.reduce(
      (max, curr) =>
        curr.totalRenewalsCount > max.totalRenewalsCount ? curr : max,
      typeSummary[0]
    );
    
    mostFrequentlyRenewedType = mostFrequentTypeObj?.documentType ?? '-';
    

    // console.log("mostFrequentlyRenewedType Name:", mostFrequentlyRenewedType);



    //summary average renewal frequency
    const overallAverageRenewalFrequency = totalDocumentsCount
      ? summaryRenewalFrequencies.reduce((sum, freq) => sum + freq, 0) / totalDocumentsCount
      : 0;

    // Format the overall average renewal frequency
    const totalOverdueDocuments = typeSummary.reduce((sum, type) => sum + (type.overdueRenewalsCount || 0),0
    );
    const totalRenewalsAllTypes = typeSummary.reduce((sum, t) => sum + (t.totalRenewalsCount || 0),0
    );
    
    const weightedFrequencySum = typeSummary.reduce((sum, t) =>sum +(parseInt(t.averageRenewalFrequency) || 0) *
          (t.totalRenewalsCount || 0),0
    );
    
    const averageRenewalFrequencySummary =totalRenewalsAllTypes > 0
        ? Math.round(weightedFrequencySum / totalRenewalsAllTypes)
        : 0;
    
    const formattedOverallAverageRenewalFrequency = averageRenewalFrequencySummary > 0
      ? `${averageRenewalFrequencySummary} days` : '-';
      
    // Create the overall summary
    const overallSummary = {
      totalDocument: totalDocumentsCount,
      documentType: mostFrequentlyRenewedType,
      averageTimeInterval: formattedOverallAverageRenewalFrequency,
      overdueRenewalsCount: totalOverdueDocuments,
    };

    // Return the final summary objects
    return { typeSummary, docMasterIdSummary, overallSummary };

  }


  //getDocumentByTypeId
  getDocumentType(typeId: any) {
    return this.documentType.find((type: any) => type.id === typeId)?.value ?? typeId ?? '';
  }


  dateDiffInDays(startDate: any, endDate: any): number {
    // let start = new Date((startDate as Timestamp).toDate());
    // let end = new Date((endDate as Timestamp).toDate());
    // const diffTime = Math.floor((Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) - Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())));
    // // Convert milliseconds to days
    // const diffDays = diffTime / (1000 * 60 * 60 * 24);

    // return diffDays;

    let start = startDate instanceof Timestamp ? startDate.toDate() : startDate;
    let end = endDate instanceof Timestamp ? endDate.toDate() : endDate;
    const diffMs = start.getTime() - end.getTime();
    // Convert milliseconds to days
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    return diffDays;
  }

  getDocumentNameByID(documentId: any) {
    let value = '';
    value = this.documentMasterData.find((doc: any) => doc.id === documentId)?.title ?? ''
    return value;
  }

  //Renewal Frequency Analysis Report  end//
}


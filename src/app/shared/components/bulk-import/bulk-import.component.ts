import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, Inject, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ToasterService } from '../../services/toaster.service';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { BulkImportService } from './bulk-import.service';
import { BreakpointObserver } from '@angular/cdk/layout';
import { MatStepper, StepperOrientation } from '@angular/material/stepper';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { CustomizerSettingsService } from 'src/app/components/customizer-settings/customizer-settings.service';
import * as XLSX from 'xlsx';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { MatTableDataSource } from '@angular/material/table';
import { MatSort } from '@angular/material/sort';
import { MatPaginator } from '@angular/material/paginator';
import { number } from 'echarts';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';
import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
import { ValidationService } from '../../services/validation.service';
import { VendorMasterRoutingModule } from 'src/app/modules/vendor-master/vendor-master-routing.module';
import { BackendService } from '../../services/backend.service';
import { where } from '@angular/fire/firestore';
import * as moment from 'moment';
import { TyreMountUnmountService } from '@app/modules/tyre/tyre-mount-unmount/tyre-mount-unmount.service';


interface ValidationRule {
  condition: any;
  pattern: boolean;
  required: boolean;
  dataType: 'string' | 'email' | 'date' | 'number' | 'Array';
  maxLength: string;
  minLength: string;
  fieldType: any;//check key
  fieldName: any;
  saveAsId: boolean;
}

type ValidationRules = {
  [key: string]: ValidationRule;
};

@Component({
  selector: 'app-bulk-import',
  templateUrl: './bulk-import.component.html',
  styleUrls: ['./bulk-import.component.scss']
})
export class BulkImportComponent implements OnInit, AfterViewInit {

  @ViewChild('paginator') paginator: MatPaginator;
  @ViewChild('paginator2') paginator2: MatPaginator;

  @ViewChild(MatStepper) stepper: MatStepper;
  @ViewChild('dataTable', { read: MatSort, static: true }) sort: MatSort;
  @ViewChild('dataTable2', { read: MatSort, static: true }) sort2: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) dataTable: ElementRef;
  @ViewChild('dataTable2', { read: ElementRef }) dataTable2: ElementRef;
  stepperOrientation: Observable<StepperOrientation>;
  firstFormGroup = this._formBuilder.group({
    firstCtrl: ['', Validators.required],
  });
  secondFormGroup = this._formBuilder.group({
    secondCtrl: ['', Validators.required],
  });
  thirdFormGroup = this._formBuilder.group({
    thirdCtrl: ['', Validators.required],
  });
  form: FormGroup;
  validationRules: any;

  files: File[] = [];
  exceldata: any;
  headers: any;
  dataSource = new MatTableDataSource();
  displayedColumns: any;
  finalDisplayColumns: any = [];
  key: any;
  arrayBuffer: any;
  file: any;
  filelist: any;
  sampledata: any;
  validationList: any;
  toggle: false;
  errorlist: any;
  valrules: any;
  showErrorRows: boolean = false;
  delete = false;
  rules: ValidationRules | undefined;
  deletedRows: Set<any> = new Set<any>(); // Track deleted rows
  isEditKey: { [key: string]: boolean } = {};
  vehicleMakeList: any = [];
  vehicleModelList: any = [];
  finalImportData: any = [];
  finalImportDataSource = new MatTableDataSource();
  private idCache = new Map();
  private customFieldCache: Map<string, any> = new Map();
  private processingCustomFields: Map<string, Promise<any>> = new Map();
  showLoader: boolean = false;
  stockInwardColumns = ["Warranty Period", "Duration", "Serial Numbers", "Start Date", "End Date", "UOM"];
  dateColumns = ['start date', 'end date', 'birth date', 'join date'];
  tyreEntryColumns = ['Axel', 'Position'];
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<BulkImportComponent>,
    public dialog: MatDialog,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private cdRef: ChangeDetectorRef,
    private backendService: BackendService,
    private bulkimportService: BulkImportService,
    breakpointObserver: BreakpointObserver,
    private _formBuilder: FormBuilder,
    public themeService: CustomizerSettingsService,
    private httpClient: HttpClient,
    public vtmService: VehicleTypeMasterService,
    private validationService: ValidationService,
    private tyreMountUnmountService: TyreMountUnmountService
  ) {
    // console.log("data", this.data);

    //getValidation Rules

    this.bulkimportService.getValidation('validations').subscribe(res => {
      //console.log(res, 'data');
      if (this.data.pageName) {
        const response = res.find((res: any) => res.id === this.data.pageName + 'Validations');
        if (response) {
          // console.log("response", response);
          this.valrules = response;
        }
        else {
          console.log('No records found! ');
        }
      }
    })
    this.stepperOrientation = breakpointObserver
      .observe('(min-width: 800px)')
      .pipe(map(({ matches }) => (matches ? 'horizontal' : 'vertical')));

  }
  ngAfterViewInit(): void {
    if (this.finalImportDataSource) {
      this.finalImportDataSource.paginator = this.paginator2;
      this.finalImportDataSource.sort = this.sort2;
    }

  }
  async ngOnInit() {
    ////   to update any field in validation collection---this required only when the any changes in field
    // // also in bulk import service add pages and values as per requirement
    // this.bulkimportService.updateValidation(this.data.pageName + "Validations").then((success: any) => {
    //   if (success) {
    //     console.log("validation Update")
    //   }
    // })
    //   .catch(() => {
    //     console.log("Error while updating")
    //   });
    await this.bulkimportService.Initialize();
    if (this.data.pageName === "tyreEntry") {
      await this.bulkimportService.loadVehicleConfigData();
      await this.bulkimportService.prepareVehicleAxleData();
    }
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
    // this.finalImportDataSource.paginator=this.paginator2;
    // this.finalImportDataSource.sort=this.sort2;
  }




  onSelect(event: any) {
    // console.log(event);
    if (this.files && this.files.length >= 2) {
      this.onRemove(this.files[0]);
    }
    this.files = event.addedFiles;
    this.file = event.addedFiles[0];
    // console.log(event.addedFiles[0]) ;    
    let fileReader = new FileReader();
    fileReader.readAsArrayBuffer(this.file);
    // console.log(this.file)    
    fileReader.onload = (e) => {
      this.arrayBuffer = fileReader.result;
      var data = new Uint8Array(this.arrayBuffer);
      var arr = new Array();
      for (var i = 0; i != data.length; ++i) arr[i] = String.fromCharCode(data[i]);
      var bstr = arr.join("");
      var workbook = XLSX.read(bstr, { type: "binary", cellDates: true });
      //template
      var first_sheet_name = workbook.SheetNames[0];
      // console.log( first_sheet_name);  
      var worksheet = workbook.Sheets[first_sheet_name];
      var array = XLSX.utils.sheet_to_json(worksheet, { raw: true });
      this.headers = XLSX.utils.sheet_to_json(worksheet, { header: 1 }).shift();
      // Read the data with raw values
      const jsonData: any = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true });
      if (jsonData.length > 0) {
        // Set headers from the first row
        this.headers = jsonData[0].map((header: any) => header.endsWith('*') ? header.slice(0, -1) : header || `empty_${Math.random()}`);
        // Process the rows
        this.filelist = jsonData.slice(1).map((row: any) => {
          let result: any = {};
          this.headers.forEach((header: any, index: any) => {
            // Replace empty fields with null or undefined
            result[header] = row[index] === "" ? null : row[index];
          });
          return result;
        });
      }
      //   console.log("excel Data",this.filelist);
      let displaycolumns = [];
      // console.log("headers", this.headers);

      displaycolumns = this.checkRequiredColumns(this.headers, this.valrules);
      this.displayedColumns = ["isValid", ...displaycolumns, "delete"];
      this.finalDisplayColumns = [...displaycolumns];

      this.filelist = this.transformData(this.filelist);


    }

  }
  onRemove(event: any) {
    this.files.splice(this.files.indexOf(event), 1);
    this.file = null;
  }
  toggleTheme() {
    this.themeService.toggleTheme();
  }



  close(status?: string) {
    this.dialogRef.close(status);

  }

  downloadTemplate(event: Event) {
    event.preventDefault();
    event.stopPropagation();

    if (this.data.template != "") {
      window.open("../assets/" + this.data.template + ".xlsx");
    }
  }

  async applyValidation() {
    this.showErrorRows = true;
    if (!this.valrules) {
      console.error('Validation rules are not defined.');
      return;
    }


    this.exceldata = this.filelist.filter((row: any) => row.delete !== false).map((row: any, index: any) => {
      let isValid = true;
      // console.log("row",row);
      // const validationRule =this.valrules;
      for (const [key, rule] of Object.entries(this.valrules)) {
        const value = row[key];
        // console.log("key", key, "value", value);

        if (key != "id") {
          // console.log('val' ,value)
          // const validationRule = rule as ValidationRule;
          const { isError, errorMessage } =
            this.validateAndGetError(value, key, row, index);

          // console.log("isError", isError, errorMessage)
          if (isError) {
            isValid = false;
            // break;
          }

        }
      }
      //  console.log('errormsg',errorMessage);
      return { ...row, isValid };
    });
    // Debugging: Log filtered exceldata
    //console.log('Excel Data:', this.exceldata);




  }

  setTyreSizeCode(row: any, index: any) {
    const tyreConstructionType =
      row['Tyre construction'] == 'radial'
        ? 'R'
        : row['Tyre construction'] == 'bias'
          ? 'B'
          : '';
    // console.log("tyreConstruction", row['Tyre construction']);
    const sizecode = `${row['Tyre width']}/${row['Aspect ratio']
      } ${tyreConstructionType}${row['Tyre diameter']
      } ${row['Load index']
      }${row['Speed rating']?.toUpperCase()}`;

    return sizecode;
  }
  checkRequiredColumns(columns: any, valrules: any) {
    let displaycolumns: any = [];

    // Iterate over the original headers and filter based on validation rules
    for (const col of columns) {
      let column = col.toString().trim();
      const validationRule = valrules?.[column]; // Fetch the validation rule for this column

      // If the column exists in valrules and is required, add it to displaycolumns
      //for stock inward entry inWarrnty columns as per flag

      //for tyreEntry axle , position columns required base on location type
      if (this.data.pageName === "stockInwardEntry" || this.data.pageName === "tyreEntry") {
        if (validationRule && validationRule.required) {
          displaycolumns.push(column);

        }
        else if (this.stockInwardColumns.includes(column)) {
          displaycolumns.push(column);
        }
        else if (this.tyreEntryColumns.includes(column)) {
          displaycolumns.push(column);
        }

      } else {
        if (validationRule && validationRule.required) {
          displaycolumns.push(column);
        }
      }
    }


    // console.log(displaycolumns, 'displaycolumns');
    return displaycolumns;
  }


  loadExceldata() {
    try {
      // console.log("this.file", this.file);
      // console.log("this.files", this.files);
      // console.log("this.filelist", this.filelist);
      // console.log("this.exceldata", this.exceldata);

      //load Excel data
      if (this.files.length > 0) {
        this.applyValidation();
        // this.exceldata= this.filelist;
        this.exceldata = this.exceldata?.filter((row: any) => !row?.delete);
        this.dataSource.data = this.exceldata?.filter((row: any) => !row?.delete);
        // console.log('load Excel data', this.dataSource.data)
      }
      else {
        this.filelist = null;
        this.exceldata = null;
        this.dataSource.data = this.exceldata;

      }
      this.dataSource.sort = this.sort;
      this.dataSource.paginator = this.paginator;


    }
    catch (error) {
      console.error('Error loading Excel file:', error);
    }

  }

  private isValidPattern(value: any, pattern: any): boolean {
    //vehicle valid No:MH12AB1238
    //vehicle Invalid No:MH ,MH12 etc

    const cleanedValue = String(value).trim();
    const correctedPattern = pattern.replace(/\\\\/g, '\\'); // Fix extra escaping    
    const regex = new RegExp(correctedPattern);
    //console.log(value,pattern)
    return regex.test(cleanedValue);

  }

  private isValidEmail(value: any): boolean {
    // const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const regex = new RegExp(emailRegex);
    // console.log("emailRegex.test(value) value", emailRegex.test(value))
    return regex.test(value);
  }

  private isValidDate(value: any): boolean {
    if (value instanceof Date) {
      return !isNaN(value.getTime());
    }

    if (typeof value !== 'string') {
      return false;
    }

    const dateregex = /^\d{2}-\d{2}-\d{4}$/;
    if (!dateregex.test(value)) {
      return false;
    }

    const [day, month, year] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    return (
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    );
  }

  //check valid number field
  private isValidNumber(value: any): boolean {
    return !isNaN(Number(value));
    // return numberField ? true : false;
  }

  //for the emp birth date and join date  diff 18 used this condition ..
  //use this function for this type on conditions
  private isValidCondition(validationRulecondition: any, value: any, disCol: any, row: any, dataType: any): boolean {
    // console.log(validationRulecondition);

    validationRulecondition.forEach((element: any) => {
      var conditionField = "", conditionValue = "", FieldValue1 = "", FieldValue2 = "";
      if (element.conditionField.startsWith('[') && element.conditionField.endsWith(']')) {
        conditionField = element.conditionField.substring(1, element.conditionField.length - 1);
        FieldValue1 = row[conditionField];
      }
      else {
        conditionField = element.conditionField;
        FieldValue1 = conditionField;
      }
      if (element.conditionValue.startsWith('[') && element.conditionValue.endsWith(']')) {
        conditionValue = element.conditionValue.substring(1, element.conditionValue.length - 1);
        FieldValue2 = row[conditionValue];

      }
      else {
        conditionValue = element.conditionValue;
        FieldValue2 = conditionValue;
      }






    });
    return true;
  }


  //to check foreign keys ref for specified filed
  private isValidFieldType(validationRuleCondition: any, value: any, disCol: any, row: any, dataType: any) {
    // Check if the condition involves a foreign key validation
    let controllingValue: any = "";
    let { foreignKeyRefCollection, collectionRef, type, controllingField } = validationRuleCondition;
    const checkValidity = (valueToCheck: string, collectionToValidate: any[], fieldName: any) => {
      const isValid = this.bulkimportService.checkInvalidData(valueToCheck, collectionToValidate, fieldName);
      return !isValid;
    };

    const checkValidArray = (arrayToCheck: string[], validValues: string[]) => {
      // console.log("arrayToCheck", arrayToCheck, "validatingArray", validatingArray);

      const isValid = arrayToCheck.every(item => validValues.includes(item?.toLowerCase()))
      return isValid

    }

    if (typeof foreignKeyRefCollection === 'object' && controllingField) {
      if (row?.[controllingField]) {
        controllingValue = row?.[controllingField].toLowerCase();
        collectionRef = foreignKeyRefCollection?.[controllingValue];
      }
      else {
        return false;
      }
    }

    //check the validation here    

    // Handle specific foreign key reference collections
    if (validationRuleCondition?.type === 'Foreign Key' && collectionRef) {
      switch (collectionRef) {
        case 'vehicleMake':
          const makeListData = [...new Map(this.bulkimportService.vehicleTypeMaster?.map((item: any) => [item['makeId']?.toUpperCase(), item])).values()];
          const vehicleMakesListData = this.bulkimportService.vehicleMake;
          const vehicleMakeId = vehicleMakesListData.find((res: any) => res.value === value.trim())?.id ?? '';
          this.vehicleMakeList = vehicleMakesListData?.filter((vehicleMake: any) =>
            makeListData.some((make: any) => make['makeId'] === vehicleMake['id'])
          );
          // console.log('vehicleMake',vehicleMakeId,value)
          return checkValidity(value, this.vehicleMakeList, "value");

        case 'vehicleModel':
          const vehicleMakeIdForModel = this.bulkimportService.vehicleMake?.find((res: any) => res.value === row['Make'])?.id ?? '';
          const filteredModels = this.bulkimportService.vehicleTypeMaster?.filter(item => item.makeId === vehicleMakeIdForModel
            && item.status === 'Active');
          // console.log("filteredModels", filteredModels, vehicleMakeIdForModel);

          this.vehicleModelList = this.bulkimportService.vehicleModel?.filter((vehicle: any) =>
            filteredModels.some(model => vehicle.id === model.modelId)
          );
          // console.log('vehicleModel', this.vehicleModelList, this.bulkimportService.vehicleModel)
          return checkValidity(value.trim(), this.vehicleModelList, "value");

        case 'location':
          let locationMasterData: any = [];
          if (this.valrules?.id === "tyreEntryValidations") {
            if (controllingValue === 'warehouse') {
              locationMasterData = this.bulkimportService.filteredLoactionMaster;
            }
          }
          else if (this.valrules?.id === "vehicleMasterValidations") {
            locationMasterData = this.bulkimportService.loactionMaster.filter((res: any) => res?.locationType.includes('Office'));
          }
          else if (this.valrules?.id === "stockInwardEntryValidations") {
            locationMasterData = this.bulkimportService.filteredLoactionMaster.filter((res: any) => res?.locationType.includes('Warehouse'));
          }
          else {
            locationMasterData = this.bulkimportService.loactionMaster;
          }
          return checkValidity(value.trim(), locationMasterData, "locationName");
        case 'vehicleCategories':
          //  console.log('value',checkValidity(value.trim(), this.bulkimportService.loactionMaster))
          return checkValidity(value.trim(), this.bulkimportService.vehicleCategories, "categoryName");
        case 'fuelTypes':
          //  console.log('value',checkValidity(value.trim(), this.bulkimportService.loactionMaster))
          return checkValidity(value.trim(), this.bulkimportService.fuelTypes, "value");
        case 'DocumentType':
          return checkValidity(value.trim(), this.bulkimportService.documentType, "value");
        case 'documentMaster':
          return checkValidity(value.trim(), this.bulkimportService.documentMaster, "title");
        case 'axleConfigurations':
          return checkValidity(value.trim()?.toString().toLowerCase(), this.bulkimportService.axleConfigurations, "value");

        case 'transmissionTypes':
          return checkValidity(value.trim(), this.bulkimportService.transmissionTypes, "value");

        case 'tyreSize':
          return checkValidity(value.trim(), this.bulkimportService.tyreSizes, "sizeCode");

        case 'vendorServices':
          const services = value.split(',')
          const validValues = this.bulkimportService.vendorServices.map((item: any) => item?.key?.toLowerCase())
          return checkValidArray(services, validValues);
          break;
        case 'cityStateLists':
          let isValid: boolean = true;
          const cityStateKeyPair = [{
            citykey: "Parmenent City", stateKey: "Parmenent State"
          }, { citykey: "Correspondence City", stateKey: "Correspondence State" },
            , { citykey: "City", stateKey: "State" },
          ]
          let stateFieldname = cityStateKeyPair.find(res => res?.citykey === disCol)?.stateKey ?? '';
          const state = value?.toString().toLowerCase().trim();
          const city = row[stateFieldname]?.toString().toLowerCase().trim();
          if (city && state) {
            let data = this.bulkimportService.cityStateLists.find((res: any) =>
              res.state.toLowerCase().trim() === state
              && res.city.toLowerCase().trim() === city) ?? [];
            if (data && !Array.isArray(data)) {
              isValid = true;
            }
            else {
              isValid = false
            }
          }
          return isValid;
          break;
        case 'vehicleMaster':
          let vehicleMasterData: any = [];
          if (this.valrules?.id === "tyreEntryValidations") {
            if (controllingValue === 'vehicle') {
              vehicleMasterData = this.bulkimportService.vehicleMasterData;
            }
          }
          if (this.valrules?.id === "documentScheduleValidations") {
            return checkValidity(value.trim(), this.bulkimportService.vehicleMasterData, "numberPlate");
          }
          return checkValidity(value.trim(), this.bulkimportService.allVehicleMasterData, "numberPlate");
          break;
        case 'vendorMaster':
          return checkValidity(value.trim(), this.bulkimportService.vendorMasterData, "vendorName");
        case 'employeeMaster':
          return checkValidity(value.trim(), this.bulkimportService.empData, "name");
        case 'serviceCategoryMaster':
          return checkValidity(value.trim(), this.bulkimportService.serviceCategoryMaster, "categoryName");
        case 'serviceItemMaster':
          return checkValidity(value.trim(), this.bulkimportService.serviceItemMaster, "itemName");
        // case 'partMaterialMaster':
        //   return checkValidity(value.trim(), this.bulkimportService.partMasterData, "partName");
        default:
          return true; // If the foreign key reference collection is not recognized, return true (invalid)
      }

    }
    else if (validationRuleCondition?.type === 'Unique Key' && validationRuleCondition?.collectionRef) {
      // Handle specific unique key reference collections
      switch (disCol) {

        //labour job master
        case 'Job Name': {

          const labourMasterData = this.bulkimportService.labourJobMaster;
          // console.log(labourMasterData,"labourMasterData");
          const isUniqueInLabourMasterData = !labourMasterData.some((item: any) => item['jobName']?.toString().trim() === value);
          let NumberPlateInRow: any;
          let isUniqueInFileList: boolean = true;

          const matchingRowsInFile = this.exceldata?.filter((file: any) => file['Job Name']?.toString() === value);

          if (matchingRowsInFile?.length > 1) {
            isUniqueInFileList = false;
          }


          const isUnique = isUniqueInLabourMasterData && isUniqueInFileList;
          // console.log(isUnique,"isUniqueLabourJobMaster")
          return isUnique;
        }
          break;
        case 'Licence Plate Number': {
          const vehicleMasterData = this.bulkimportService.vehicleMasterData;
          // Filter out active vehicles and ensure 'numberPlate' is defined
          const activeVehicles = vehicleMasterData?.filter((x: any) => x['status'] === 'Active' && x['numberPlate'] !== undefined && x['numberPlate'] !== null) || [];

          const isUniqueInVehicleMasterData = !activeVehicles.some((item: any) => item['numberPlate'] === value);
          let NumberPlateInRow: any;
          let isUniqueInFileList: boolean = true;

          const matchingRowsInFile = this.exceldata?.filter((file: any) => file['Licence Plate Number'] === value);
          //  console.log(matchingRowsInFile, 'matchingRowsInFile');

          if (matchingRowsInFile?.length > 1) {
            isUniqueInFileList = false;
          }

          // console.log(isUniqueInFileList, 'isUniqueInFileList');


          const isUnique = isUniqueInVehicleMasterData && isUniqueInFileList;

          return isUnique;
        }

          break;
        case 'Vendor Name': {
          const vendorMasterData = this.bulkimportService.vendorMasterData;
          // Filter out active vehicles and ensure 'numberPlate' is defined
          // const activeVehicles = vehicleMasterData?.filter((x: any) => x['status'] === 'Active' && x['numberPlate'] !== undefined && x['numberPlate'] !== null) || [];

          const isUniqueInVendorMasterData = !vendorMasterData.some((item: any) => item['vendorName']?.toString().trim() === value);
          let NumberPlateInRow: any;
          let isUniqueInFileList: boolean = true;

          const matchingRowsInFile = this.exceldata?.filter((file: any) => file['Vendor Name']?.toString() === value);
          //  console.log(matchingRowsInFile, 'matchingRowsInFile');

          if (matchingRowsInFile?.length > 1) {
            isUniqueInFileList = false;
          }

          // console.log(isUniqueInFileList, 'isUniqueInFileList');


          const isUnique = isUniqueInVendorMasterData && isUniqueInFileList;

          return isUnique;
        }

          break;
        case 'Driver Name': {
          const driverData = this.bulkimportService.driverData;
          // Filter out active vehicles and ensure 'numberPlate' is defined
          // const activeVehicles = vehicleMasterData?.filter((x: any) => x['status'] === 'Active' && x['numberPlate'] !== undefined && x['numberPlate'] !== null) || [];

          const isUniqueIndriverData = !driverData.some((item: any) => item['name'].toString()?.toLowerCase() === value.toString().toLowerCase());
          let NumberPlateInRow: any;
          let isUniqueInFileList: boolean = true;

          const matchingRowsInFile = this.exceldata?.filter((file: any) => file['Driver Name']?.toString().toLowerCase() === value.toString().toLowerCase());
          //  console.log(matchingRowsInFile, 'matchingRowsInFile');

          if (matchingRowsInFile?.length > 1) {
            isUniqueInFileList = false;
          }

          // console.log(isUniqueInFileList, 'isUniqueInFileList');


          const isUnique = isUniqueIndriverData && isUniqueInFileList;

          return isUnique;
        }

          break;
        case 'Driver Code': {
          const driverData = this.bulkimportService.driverData;
          // Filter out active vehicles and ensure 'numberPlate' is defined
          // const activeVehicles = vehicleMasterData?.filter((x: any) => x['status'] === 'Active' && x['numberPlate'] !== undefined && x['numberPlate'] !== null) || [];

          const isUniqueIndriverData = !driverData.some((item: any) => item['employeeCode']?.toString().toLowerCase() === value.toString().toLowerCase());
          let NumberPlateInRow: any;
          let isUniqueInFileList: boolean = true;

          const matchingRowsInFile = this.exceldata?.filter((file: any) => file['Driver Code']?.toString().toLowerCase() === value.toString().toLowerCase());
          //  console.log(matchingRowsInFile, 'matchingRowsInFile');

          if (matchingRowsInFile?.length > 1) {
            isUniqueInFileList = false;
          }

          // console.log(isUniqueInFileList, 'isUniqueInFileList');


          const isUnique = isUniqueIndriverData && isUniqueInFileList;

          return isUnique;
        }

          break;
        case 'Licence Number': {
          const driverData = this.bulkimportService.driverData;
          // Filter out active vehicles and ensure 'numberPlate' is defined
          // const activeVehicles = vehicleMasterData?.filter((x: any) => x['status'] === 'Active' && x['numberPlate'] !== undefined && x['numberPlate'] !== null) || [];

          const isUniqueIndriverData = !driverData.some((item: any) => item['licenceNo'] === value);
          let NumberPlateInRow: any;
          let isUniqueInFileList: boolean = true;

          const matchingRowsInFile = this.exceldata?.filter((file: any) => file['Licence Number'] === value);
          //  console.log(matchingRowsInFile, 'matchingRowsInFile');

          if (matchingRowsInFile?.length > 1) {
            isUniqueInFileList = false;
          }

          // console.log(isUniqueInFileList, 'isUniqueInFileList');


          const isUnique = isUniqueIndriverData && isUniqueInFileList;

          return isUnique;
        }

          break;

        case 'Tyre Id':
          const tyreEntryData = this.bulkimportService.tyreEntryData;
          //check in collection if exist or not      
          const isUniquetyreEntryData = !tyreEntryData.some((item: any) => item['tyreId'] === value);
          let isUniqueInFileList: boolean = true;
          //check in rows if any other row contains same data or not
          const matchingRowsInFile = this.exceldata?.filter((file: any) => file['Tyre Id'] === value);

          if (matchingRowsInFile?.length > 1) {
            isUniqueInFileList = false;
          }

          const isUnique = isUniquetyreEntryData && isUniqueInFileList;

          return isUnique;


          break;

        case 'Size code': {
          const tyreSizes = this.bulkimportService.tyreSizes;
          const isUniqueIndriverData = !tyreSizes.some((item: any) => item['sizeCode']?.toString().toLowerCase() === value.toLowerCase());
          let NumberPlateInRow: any;
          let isUniqueInFileList: boolean = true;

          const matchingRowsInFile = this.exceldata?.filter((file: any) => file['Size code']?.toString().toLowerCase() === value.toLowerCase());
          //  console.log(matchingRowsInFile, 'matchingRowsInFile');

          if (matchingRowsInFile?.length > 1) {
            isUniqueInFileList = false;
          }

          // console.log(isUniqueInFileList, 'isUniqueInFileList');


          const isUnique = isUniqueIndriverData && isUniqueInFileList;

          return isUnique;
        }

          break;

        case 'Employee Code': {
          const empData = this.bulkimportService.empData;
          const isUniqueIndriverData = !empData.some((item: any) => item['employeeCode']?.toString().trim().toLowerCase() === value.toString().trim().toLowerCase());
          let NumberPlateInRow: any;
          let isUniqueInFileList: boolean = true;

          const matchingRowsInFile = this.exceldata?.filter((file: any) => file['Employee Code']?.toString().trim().toLowerCase() === value.toString().trim().toLowerCase());

          if (matchingRowsInFile?.length > 1) {
            isUniqueInFileList = false;
          }

          const isUnique = isUniqueIndriverData && isUniqueInFileList;

          return isUnique;
        }

          break;
        case 'Service item name':
        case 'Service Item Name': {
          const empData = this.bulkimportService.serviceItemMaster;
          const isUniqueInData = !empData.some((item: any) => item['itemName']?.toString().trim().toLowerCase() === value.toString().trim().toLowerCase());
          let NumberPlateInRow: any;
          let isUniqueInFileList: boolean = true;

          const matchingRowsInFile = this.exceldata?.filter(
            (file: any) =>
              file['Service item name']?.toString().trim().toLowerCase() ===
              value.toString().trim().toLowerCase() ||
              file['Service Item Name']?.toString().trim().toLowerCase() ===
              value.toString().trim().toLowerCase()
          );


          if (matchingRowsInFile?.length > 1) {
            isUniqueInFileList = false;
          }

          const isUnique = isUniqueInData && isUniqueInFileList;

          return isUnique;
        }

          break;
        case 'Category name':
        case 'Category Name': {

          const Data = this.bulkimportService.serviceCategoryMaster;
          const isUniqueInData = !Data.some((item: any) => item['categoryName']?.toString().trim().toLowerCase() === value.toString().trim().toLowerCase());
          let NumberPlateInRow: any;
          let isUniqueInFileList: boolean = true;

          const matchingRowsInFile = this.exceldata?.filter(
            (file: any) =>
              file['Category Name']?.toString().trim().toLowerCase() ===
              value.toString().trim().toLowerCase() ||
              file['Category name']?.toString().trim().toLowerCase() ===
              value.toString().trim().toLowerCase()
          );


          if (matchingRowsInFile?.length > 1) {
            isUniqueInFileList = false;
          }

          const isUnique = isUniqueInData && isUniqueInFileList;

          return isUnique;
        }

          break;




        default:
          return true; // If the foreign key reference collection is not recognized, return true (valid)
      }
    }
    else if (validationRuleCondition?.type === 'static') {
      return this.isValidStaticDropdown(value, disCol, row);
    }


    return true
  }


  private isValidStaticDropdown(value: any, disCol: any, row: any) {
    let isValid: boolean = true; let ownerShipData: any = []; let tyreLocationTypeData: any = []; let tyreConstruction: any = []; let durationData: any = [];
    if (disCol === 'Ownership Type') {
      ownerShipData = this.bulkimportService.ownershipTypes.find(res => res.viewValue.toLowerCase() === value.toLowerCase()) ?? [];
      if (ownerShipData.length === 0) {
        isValid = false;
      }
    }
    else if (disCol === "Location Type") {
      // tyreLocationTypeData = this.bulkimportService.tyreLoationType.find(res => res.value.toLowerCase() === value.toLowerCase()) ?? [];
      // if (Array.isArray(tyreLocationTypeData)) {
      //   isValid = false;
      // }
      const tyreLocationTypeData = this.bulkimportService.tyreLoationType.find(
        res => res.value.toLowerCase().trim() === value.toLowerCase().trim()
      );

      if (!tyreLocationTypeData) {
        isValid = false;
      }
    }
    else if (disCol === "Tyre construction") {
      tyreConstruction = this.bulkimportService.tyreConstruction.find(res => res.value.toLowerCase() === value.toLowerCase()) ?? [];
      if (Array.isArray(tyreConstruction)) {
        isValid = false;
      }
    }
    else if (disCol === "Duration") {
      durationData = this.bulkimportService.duration.find(res => res.value.toLowerCase() === value.toLowerCase()) ?? [];
      if (Array.isArray(durationData)) {
        isValid = false;
      }
    }
    else if (disCol === "Periods In Time") {
      const durationData =
        this.bulkimportService.duration.find(
          res => res.value.toLowerCase() === value?.toString().toLowerCase()
        ) ?? null;

      if (!durationData) {
        isValid = false;
      }
    }

    return isValid
  }


  getIconName(isValid: boolean): string {
    return isValid === false ? 'highlight_off' : 'check_circle';
  }
  deleteRow(row: any): void {
    // Show confirmation dialog
    const enterAnimationDuration = '225ms';
    const exitAnimationDuration = '225ms';
    const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        title: 'Are you sure?',
        message: 'Do you want to delete the record?',
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
      },
    });
    consfirmDialogRef.afterClosed().subscribe(result => {
      if (result) {

        this.deletedRows.add(row);
        this.exceldata?.forEach((element: any) => {
          if (row === element) {
            element.delete = true;
          }
        });

        this.filelist = this.exceldata;
        //bind datasource
        this.dataSource.data = this.dataSource.data.filter(item => item !== row); // Remove from dataSource
        this.dataSource.sort = this.sort;
        this.dataSource.paginator = this.paginator;
        //console.log( this.dataSource.data)

      }
    });
  }




  // validation method with error msg
  validateAndGetError(value: any, disCol: any, element: any, rowIndex?: number): { isError: boolean, errorMessage: any } {
    // console.log(this.valrules?.id)
    // console.log("value: any, disCol: any, element: any", value, disCol, element)
    let hasError = false; // Custom validation logic
    let hasErrorForPage = false;
    let errorMessage: string[] = [];
    let dataType: 'string' | 'email' | 'date' | 'number' | 'Array';

    const isInWarranty = element['In Warranty'] === true || element['In Warranty']?.toString().toLowerCase() === 'true';
    const isTyreLocationVehicle = element['Location Type']?.toString().toLowerCase() === 'vehicle' ? true : false;

    for (const [key, rule] of Object.entries(this.valrules)) {
      const validationRule = rule as ValidationRule;
      // console.log("key", key, "rule", rule);

      if (disCol === key) {
        dataType = validationRule.dataType;
        const isStockInwardField = this.stockInwardColumns.includes(key) && key != "UOM";
        const isTyreEntryField = this.tyreEntryColumns.includes(key) && key != 'Axel';
        const isRequired = (
          (this.valrules?.id === 'stockInwardEntryValidations' && isInWarranty && isStockInwardField)
          || (this.valrules?.id === 'tyreEntryValidations' && isTyreEntryField && isTyreLocationVehicle)
          || validationRule.required
        );
        if (isRequired && (value === null || value === undefined || value === '')) {
          errorMessage.push(key + ' is required');
        }


        if (this.valrules?.id === "vehicleTypeMasterValidations" || key === "Category" || key === "Make" || key === "Model") {
          const category = element['Category'] ? element['Category']?.toString() : '';
          const make = element['Make'] ? element['Make']?.toString() : '';
          const model = element['Model'] ? element['Model']?.toString() : '';

          if (key === "Category" || key === "Make" || key === "Model") {
            const catId = this.bulkimportService.vehicleCategories?.find((x: any) => x.value?.toString()?.toUpperCase()?.trim() === category?.toString().toUpperCase()?.trim());
            const makeId = this.bulkimportService.vehicleMake?.find((x: any) => x.value?.toString().toUpperCase()?.trim() === make?.toString().toUpperCase()?.trim());
            const modelId = this.bulkimportService.vehicleModel?.find((x: any) => x.value?.toString().toUpperCase()?.trim() === model?.toString().toUpperCase()?.trim()
              && x?.makeId == makeId?.id);

            const fieldExists = this.bulkimportService.vehicleTypeMaster?.find(x =>
              x?.makeId === makeId?.id &&
              x?.modelId === modelId?.id &&
              x?.categoryId === catId?.id
            );

            const matchingRowsInFile = this.exceldata?.filter((file: any) =>
              file['Category']?.toString().toUpperCase().trim() === category.toUpperCase().trim() &&
              file['Make']?.toString().toUpperCase().trim() === make.toUpperCase().trim() &&
              file['Model']?.toString().toUpperCase().trim() === model.toUpperCase().trim()
            );

            const isDuplicateInFile = matchingRowsInFile && matchingRowsInFile.length > 1;

            if (fieldExists || isDuplicateInFile) {
              errorMessage.push("Duplicate Vehicle Type");
            }
          }
        }

        if (this.valrules?.id === "documentScheduleValidations" || key === "Vehicle Name" || key === "Document Name") {
          const vehicleName = element['Vehicle Name'] ? element['Vehicle Name']?.toString() : '';
          const DocName = element['Document Name'] ? element['Document Name']?.toString() : '';

          if (key === "Vehicle Name" || key === "Document Name") {
            const vehicleId = this.bulkimportService.vehicleMasterData?.find((x: any) => x.numberPlate?.toString()?.toUpperCase()?.trim() === vehicleName?.toString().toUpperCase()?.trim());
            const documentId = this.bulkimportService.documentMaster?.find((x: any) => x.title?.toString().toUpperCase()?.trim() === DocName?.toString().toUpperCase()?.trim());

            const fieldExists = this.bulkimportService.documentSchedule?.find((x: any) =>
              x?.vehicleId === vehicleId?.id &&
              x?.docMasterId === documentId?.id
            );

            const matchingRowsInFile = this.exceldata?.filter((file: any) =>
              file['Vehicle Name']?.toString().toUpperCase().trim() === vehicleName.toUpperCase().trim() &&
              file['Document Name']?.toString().toUpperCase().trim() === DocName.toUpperCase().trim()
            );

            const isDuplicateInFile = matchingRowsInFile && matchingRowsInFile.length > 1;

            if (fieldExists || isDuplicateInFile) {
              errorMessage.push("Duplicate Document Type");
            }
          }
        }

        if (
          this.valrules?.id === "serviceScheduleValidations" &&
          (key === "Vehicle Name" || key === "Item Name")
        ) {
          const vehicleName = element['Vehicle Name']?.toString().trim().toUpperCase();
          const itemName = element['Item Name']?.toString().trim().toUpperCase();

          const vehicleId = this.bulkimportService.allVehicleMasterData
            ?.find((v: any) => v.numberPlate?.toUpperCase().trim() === vehicleName)?.id;

          const itemId = this.bulkimportService.serviceItemMaster
            ?.find((s: any) => s.itemName?.toUpperCase().trim() === itemName)?.id;

          const dbDuplicate = this.bulkimportService.maintenanceSchedule
            ?.some((x: any) =>
              x.selectedVehicle === vehicleId &&
              x.itemName === itemId
            );


          if (dbDuplicate) {
            errorMessage.push("Duplicate Service Schedule for this Vehicle & Item");
          }
        }


        if (this.valrules?.id === "tyreEntryValidations" && key) {
          let type = element['Location Type'];
          // if (type !== "vehicle" && type !== 'warehouse' && key==="Location Type") {
          //   errorMessage.push("Invalid Location type");

          // }
          const normalizedType = type?.toString().toLowerCase().trim();

          if (normalizedType !== "vehicle" && normalizedType !== "warehouse") {
            errorMessage.push("Invalid Location type");
          }
          // validate axel position
          let VehicleNo = element['Tyre Location']?.toString().toUpperCase().trim();
          let axel = element['Axel']?.toString().toUpperCase().trim() ?? '';
          let position = element['Position']?.toString().toUpperCase().trim() ?? '';
          let tyre = element['Tyre Id'];
          if ((key === 'Position' || key === 'Axel') && type?.toString().toLowerCase().trim() === 'vehicle') {
            const vehicleId = this.bulkimportService.vehicleMasterData
              .find((v: any) =>
                v.numberPlate?.toUpperCase().trim() === VehicleNo
              )?.id;

            const axleList = this.bulkimportService.vehicleAxleCache.get(vehicleId) || [];
            console.log(axleList);
            const normalize = (v: any) =>
              (v ?? '').toString().toUpperCase().trim();

            const matchingAxles = axleList?.filter(
              (x: any) =>
                normalize(x.axle) === normalize(axel) &&
                normalize(x.position) === normalize(position)
            );
            // Case 1: Axle position exists AND status is "mount"      
            const isMounted = matchingAxles?.some((x: any) => x.status === 'mount');

            if (isMounted) {
              const axelPosition = axel ? `${axel} - ${position}` : position;
              errorMessage.push(
                `${tyre} cannot be mounted at Axel Position ${axelPosition} for vehicle no ${VehicleNo}`
              );
            } else {
              // Case 2: Only check if not already mounted
              const hasUnmount = matchingAxles?.some((x: any) => x.status === 'unmount');

              if (!hasUnmount) {
                const axelPosition = axel ? `${axel} - ${position}` : position;
                errorMessage.push(
                  `Not a valid axle position: ${axelPosition} for vehicle no ${VehicleNo}`
                );
              }
            }
            const matchingRowsInFile = this.exceldata?.filter((file: any) =>
              file['Axel']?.toString().toUpperCase().trim() === axel &&
              file['Position']?.toString().toUpperCase().trim() === position &&
              file['Tyre Location']?.toString().toUpperCase().trim() === VehicleNo

            );

            const isDuplicateInFile = matchingRowsInFile && matchingRowsInFile.length > 1;

            if (isDuplicateInFile) {
              errorMessage.push(`Duplicate Axel Position for same vehicle ${VehicleNo}`);
            }
          }

        }
        //for tyre size
        if (this.valrules?.id === "tyreSizeEntryValidation" && key) {
          let sizeCode = this.setTyreSizeCode(element, "");
          if (sizeCode.toLowerCase().trim() != element['size code'].toLowerCase().trim()) {
            errorMessage.push('Invalid Tyre Size code');

          }
        }


        if (this.valrules?.id === "driverMasterValidations" && key) {
          const driverCode = element['Driver Code'] ? element['Driver Code']?.toString().toLowerCase() : '';
          const licenceNumber = element['Licence Number'] ? element['Licence Number']?.toString().toLowerCase() : '';

          if (key === "Driver Code" || key === "Licence Number") {

            const fieldExists = this.bulkimportService.driverData?.find((x: any) =>
              x?.employeeCode.toLowerCase() === driverCode &&
              x?.licenceNo.toLowerCase() === licenceNumber
            );

            const matchingRowsInFile = this.exceldata?.filter((file: any) =>
              file['Driver Code']?.toString().toLowerCase().trim() === driverCode &&
              file['Licence Number']?.toString().toLowerCase().trim() === licenceNumber

            );

            const isDuplicateInFile = matchingRowsInFile && matchingRowsInFile.length > 1;

            if (fieldExists || isDuplicateInFile) {
              errorMessage.push("Duplicate Driver Code And Licence Number");
            }
          }
        }

        if (this.valrules?.id === "driverMasterValidations" && key && key === 'Issuing Authority') {
          let licenceNumber = element['Licence Number']?.toString().toLowerCase().trim();
          let issuingAuthority = element['Issuing Authority']?.toString().toLowerCase().trim();
          if (issuingAuthority != licenceNumber.substring(0, 4)) {
            errorMessage.push('Invalid IssuingAuthority. IssuingAuthority must be starting four characters of licenceNumber');

          }
        }
        if (this.valrules?.id === "vehicleTypeMasterValidations" && key === 'Tyre Size') {
          const tyreSizes = this.bulkimportService.tyreSizes || [];
          const validSizeCodes = tyreSizes.map((x: any) => x.sizeCode?.toLowerCase().trim());
          const values = value?.toString().split(',').map((v: string) => v.trim().toLowerCase()) || [];
          const invalidValues = values.filter((v: any) => !validSizeCodes.includes(v));

          if (invalidValues.length > 0) {
            errorMessage.push(`Invalid Tyre Size(s): ${invalidValues.join(', ')}`);
          }
        }
        if (this.valrules?.id === "stockInwardEntryValidations" && isInWarranty && key === "Serial Numbers" && element['Quantity Received'] !== undefined) {
          const serials = String(value).split(',').map(s => s.trim()).filter(Boolean);
          const qty = Number(element['Quantity Received']);

          if (serials.length !== qty) {
            errorMessage.push(`Serial Numbers count (${serials.length}) must match Quantity Received (${qty})`);
          }

          const duplicates = serials.filter((s: any, i: any) => serials.indexOf(s) !== i);
          if (duplicates.length) {
            errorMessage.push(`Duplicate Serial Numbers found: ${[...new Set(duplicates)].join(', ')}`);
          }
        }
        if (this.valrules?.id === "stockInwardEntryValidations" && key === "In Warranty" && element['In Warranty'] !== undefined) {
          const data = this.isValidBooleanValue(element['In Warranty']);
          if (!data) {
            errorMessage.push(`In warranty must be true or false`);

          }

        }

        // part material add unit of measurement required
        if (this.valrules?.id === "stockInwardEntryValidations" && key === "UOM") {
          if (element['Part']) {
            const isValid = this.bulkimportService.checkInvalidData(element['Part'],
              this.bulkimportService.partMasterData, 'partName');

            if (isValid && (value === "" || value === null || value === undefined)) {
              errorMessage.push(`Unit of Measurement required to create part `);
            }
          }


        }

        if (
          this.valrules?.id === "maintenanceCategoryValidations" &&
          key === "Category name"
        ) {
          const categoryName = value?.toString().trim().toUpperCase();

          if (categoryName) {

            // 1️⃣ DB duplicate (Active only)
            const dbDuplicate = this.bulkimportService.serviceCategoryMaster
              ?.some((x: any) =>
                x?.status === 'Active' &&
                x?.categoryName?.toString().trim().toUpperCase() === categoryName
              );

            // 2️⃣ File duplicate (ONLY previous rows)
            let fileDuplicate = false;
            if (typeof rowIndex === 'number') {
              fileDuplicate = this.filelist
                ?.slice(0, rowIndex)
                ?.some((row: any) =>
                  row['Category name']
                    ?.toString().trim().toUpperCase() === categoryName
                );
            }

            if (dbDuplicate || fileDuplicate) {
              hasError = true;
              errorMessage.push('Duplicate Category Name');
            }
          }
        }




        // PART MATERIAL – Duplicate (Part Name + UOM)
        if (
          this.valrules?.id === "partMaterialValidations" &&
          (key === "Part Material Name" || key === "Unit of measurement")
        ) {
          const partName = element['Part Material Name'] ? element['Part Material Name']?.toString().toLowerCase().trim() : '';
          const uom = element['Unit of measurement'] ? element['Unit of measurement']?.toString().toLowerCase().trim() : '';

          if (!partName || !uom) {
            return { isError: false, errorMessage: [] };
          }

          /* ===============================
             1️⃣ CHECK DUPLICATE IN DB
          ================================ */
          const dbDuplicate = this.bulkimportService.partMaterialMaster?.some(
            (x: any) =>
              x?.partName?.toString().trim().toUpperCase() === partName &&
              x?.uom?.toString().trim().toUpperCase() === uom
          );

          /* ===============================
             2️⃣ CHECK DUPLICATE IN FILE
             (ONLY PREVIOUS ROWS)
          ================================ */
          const excelDuplicate = this.filelist
            ?.slice(0, rowIndex)
            ?.some((row: any) =>
              row['Part Material Name']
                ?.toString().trim().toUpperCase() === partName &&
              row['Unit of measurement']
                ?.toString().trim().toUpperCase() === uom
            );

          if (dbDuplicate || excelDuplicate) {
            return {
              isError: true,
              errorMessage: [
                "Duplicate Part Material with same Unit of Measurement"
              ],
            };
          }
        }



        if (value === null || value === undefined || value === '') {

        }
        else {
          if (validationRule.dataType === 'email' && !this.isValidEmail(value)) {
            errorMessage.push('Email must be in the format xxx@xxx.xxx');
          }
          if (validationRule.dataType && validationRule.dataType === 'date' && !this.isValidDate(value)) {

            errorMessage.push('This is not valid date format');
          }
          if (validationRule.pattern && !this.isValidPattern(value, validationRule.pattern)) {

            errorMessage.push('This is not valid format');
          }
          if (
            validationRule.dataType === 'number' &&
            value !== null &&
            value !== undefined &&
            value !== '' &&
            isNaN(Number(value)) && !this.isValidNumber(value)
          ) {
            errorMessage.push('Please enter valid number format');
          }

          if (validationRule.minLength && value?.length < parseInt(validationRule.minLength)) {
            errorMessage.push('Minimum length is ' + validationRule.minLength);

          }
          if (validationRule.maxLength && value?.length > parseInt(validationRule.maxLength)) {
            errorMessage.push('Maximum character limit (' + validationRule.maxLength + ') exceeded ');

          }
          if (validationRule.condition && !this.isValidCondition(validationRule.condition, value, disCol, element, dataType)) {
            if (this.valrules?.id === "employeeMasterValidations" && disCol === "Join Date") {
              errorMessage.push('Join Date must be greater than Birth Date');
            }
          }
          //dont check for vehicleTypeMaster tyreSize
          // for stockInwardEntryValidation Page check as per InWarranty value
          if ((this.valrules?.id !== 'stockInwardEntryValidations' ||
            (this.valrules?.id === "stockInwardEntryValidations")) &&
            validationRule.fieldType && dataType !== "Array"
            && !this.isValidFieldType(validationRule.fieldType, value?.toString().trim(), disCol, element, dataType)) {

            if (validationRule.fieldType.type === 'Foreign Key') {
              errorMessage.push('Invalid ' + value + "." + disCol + " not found");
            }
            else if (validationRule?.fieldType?.type === 'Unique Key') {
              errorMessage.push(value + " already exists in " + validationRule?.fieldType?.collectionRef + ' or some other row also contains the same value');
            }
            else if (validationRule?.fieldType?.type === 'static') {
              errorMessage.push('Invalid ' + value + "." + disCol + " not found");
            }

          }

        }

      }
    }

    // console.log("errorMessage", errorMessage);
    // IMP : check validation errors and if any row filed have error then return that error
    if (errorMessage.length > 0) {
      return { isError: !hasError, errorMessage };

    }

    return { isError: hasError, errorMessage };
  }



  isValidBooleanValue(value: unknown): boolean | null {
    if (typeof value === "boolean") return true;
    if (typeof value === "string") {
      if (value.toString().trim().toLowerCase() === "true" || value.toString().trim().toLowerCase() === "false") return true;
    }
    return false; // invalid boolean
  }

  // transformData(data: any[]): any[] {
  //   return data.filter(item => {
  //     // Check if any of the values in the item are not undefined
  //     const rowEmpty = Object.values(item).every((res: any) => res === undefined);

  //     if (!rowEmpty) {
  //       // If the row is not empty, transform it
  //       let transformedItem: any = { ...item };
  //       for (const key in item) {
  //         if (item.hasOwnProperty(key) && key != "") {
  //           const value = item[key];
  //           // If the value is a valid date, transform it
  //           if (typeof value === 'object' && !isNaN(Date.parse(value))) {
  //             transformedItem[key] = this.transformDate(value);
  //           }
  //         }
  //       }
  //       //  console.log(transformedItem);
  //       return true;
  //     }

  //     return false;
  //   });
  // }
  transformData(data: any[]): any[] {
    return data.reduce((acc: any[], item: any) => {
      const rowEmpty = Object.values(item).every((res: any) => res === undefined);

      if (!rowEmpty) {
        let transformedItem: any = { ...item };

        // NORMALIZE BOOLEAN FIELDS (IMPORTANT)
        if (transformedItem['In Warranty'] !== undefined) {
          transformedItem['In Warranty'] =
            transformedItem['In Warranty'] === true ||
            transformedItem['In Warranty']?.toString().trim().toLowerCase() === 'true' ||
            transformedItem['In Warranty']?.toString().trim().toLowerCase() === 'yes';
        }

        if (transformedItem['Maintain stock'] !== undefined) {
          transformedItem['Maintain stock'] =
            transformedItem['Maintain stock'] === true ||
            transformedItem['Maintain stock']?.toString().trim().toLowerCase() === 'true' ||
            transformedItem['Maintain stock']?.toString().trim().toLowerCase() === 'yes';
        }

        // Update Start Date if conditions match :- only for stock inward entry import
        if (
          (transformedItem['Start Date'] === undefined || transformedItem['Start Date'] === null) &&
          transformedItem['In Warranty']?.toString().trim().toLowerCase() === "true" &&
          this.data.pageName === "stockInwardEntry"
        ) {
          transformedItem['Start Date'] = new Date();
        }

        //only for part material master unit of measurement :'PCS'
        if (
          ((transformedItem['Unit of measurement'] === undefined || transformedItem['Unit of measurement'] === null) ||
            transformedItem['Unit of measurement'] === '') &&
          this.data.pageName === "partMaterial") {
          transformedItem['Unit of measurement'] = 'PCS';

        }

        //document schedule if last renewed date not given then take current date
        if (
          ((transformedItem['Last renewed Date'] === undefined || transformedItem['Last renewed Date'] === null ||
            transformedItem['Last renewed Date']?.toString()?.toLowerCase().trim() === "null") ||
            transformedItem['Last renewed Date'] === '') &&
          this.data.pageName === "documentSchedule") {
          transformedItem['Last renewed Date'] = new Date();

        }

        acc.push(transformedItem);
      }
      return acc;
    }, []);
  }



  // Function to convert date to ddmmyy format
  transformDate(dateString: string): string {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are zero-based
    const year = String(date.getFullYear()); // Get last two digits of year
    return `${day}-${month}-${year}`;
  }


  isSaveDisabled(): boolean {
    const data: any[] = this.dataSource.data || [];

    return data.every(row => row.isValid === false) || data.length === 0;
  }


  toggleErrorRows() {
    this.showErrorRows = !this.showErrorRows
    // console.log(this.showErrorRows)  
    if (!this.showErrorRows) {
      const filteredData = this.exceldata?.filter((row: any) => row.isValid === this.showErrorRows && !row.delete);
      this.dataSource = new MatTableDataSource(filteredData);
    }
    else {
      const filteredData = this.exceldata?.filter((row: any) => !row.delete);
      this.dataSource = new MatTableDataSource(filteredData);
    }
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
  }

  truncateTitle(title: string, maxLength: number) {
    //console.log("title", title);

    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;

  }

  getGlobalIndex(index: number): number {
    const pageIndex = this.paginator?.pageIndex ?? 0;
    const pageSize = this.paginator?.pageSize ?? this.dataSource.data.length;
    return index + pageIndex * pageSize;
  }



  editRow(element: any, index: any) {
    const actualIndex = this.getGlobalIndex(index);
    // console.log(element, index, "Column Index")
    for (let column in element) {
      if (column != "isValid") {
        // console.log(column)
        // this.isEditing(index,column);
        const key = `${actualIndex}-${column}`;
        //console.log("start1",key,this.isEditKey[key]);    
        this.isEditKey[key] = true;

      }


    }

  }



  onEditStart(index: any, rowdata: any, specificFields: any, column: any) {
    const actualIndex = this.getGlobalIndex(index);
    const key = `${actualIndex}-${column}`;
    // console.log("start",key,this.isEditKey);
    this.isEditKey[key] = true;
  }

  isEditing(index: any, column: any) {

    const actualIndex = this.getGlobalIndex(index);
    const key = `${actualIndex}-${column}`;
    //console.log("start1",key,this.isEditKey[key]);
    if (this.data.pageName === "tyreSize") {
      if (column === "Size code") {
        return this.isEditKey.hasOwnProperty(key) ? false : false;
      }
    }
    if (this.data.pageName === "stockInwardEntry") {
      if (column === "End Date") {
        return this.isEditKey.hasOwnProperty(key) ? false : false;
      }

    }
    return this.isEditKey.hasOwnProperty(key) ? this.isEditKey[key] : false;

  }

  onEditEnd(index: any, element: any, column: any) {
    const actualIndex = this.getGlobalIndex(index);
    //console.log(`${index}-${column}`)
    const key = `${actualIndex}-${column}`;
    if (this.isEditKey.hasOwnProperty(key)) {
      this.isEditKey[key] = false;
      //  const rowindex=this.exceldata.find((item:any)=>);
      //  if(rowindex!=-1){
      this.filelist[actualIndex][column] = element[column];//update data
      if (this.data.pageName === "tyreSize") {
        const sizecode = this.setTyreSizeCode(element, index);
        this.filelist[actualIndex]['Size code'] = sizecode;
      }

      if (this.data.pageName === "stockInwardEntry" && column === "Start Date" && (element['In Warranty'].toString().trim()?.toLowerCase() === "true")) {
        // this.filelist[actualIndex]['Start Date'] = element['Start Date']?? new Date();      
        let start = element['Start Date'];
        if (!start) {
          this.filelist[actualIndex]['Start Date'] = new Date();
        } else {
          this.filelist[actualIndex]['Start Date'] = this.parseDate(start);
        }
      }
      if (this.data.pageName === "stockInwardEntry" && (element['In Warranty'].toString().trim()?.toLowerCase() === "true")) {
        const endDate = this.getWarrantyEndDate(element);
        this.filelist[actualIndex]['End Date'] = endDate;
        this.filelist[actualIndex]['Start Date'] = element['Start Date'] ?? new Date();

      }
      this.applyValidation();//apply validation
      this.exceldata = this.exceldata?.filter((row: any) => !row.delete);
      this.dataSource.data = this.exceldata;//update datasource
      this.dataSource._updateChangeSubscription();
      //  }
    }

  }

  parseDate(val: any): Date {
    if (!val) return new Date();

    // Already a Date
    if (val instanceof Date) return val;

    let str = val.toString().trim().toLowerCase();

    // Convert things like "10oct2025" → "10 oct 2025"
    str = str.replace(/(\d+)([a-zA-Z]{3,})/, '$1 $2 ');

    const date = new Date(str);
    return isNaN(date.getTime()) ? new Date() : date;
  }

  getWarrantyEndDate(element: any) {
    let newDate: any = null;
    let period = element['Warranty Period'] as string;
    let time = element['Duration'];
    let warrantyStartDate = element['Start Date'] ?? new Date();
    let inWarranty = element['In Warranty'] ?? false;
    if (period != undefined && time != undefined && warrantyStartDate != undefined && inWarranty.toString().trim().toLowerCase() === "true") {
      newDate = moment(warrantyStartDate).add(time, period)
      // console.log("period", period);
      // console.log("time", time);
      // console.log("warrantyStartDate", warrantyStartDate);
      // console.log("newDate", newDate);
    }
    return newDate?.toDate() ?? '';
  }


  loadFinalImportdata() {
    try {


      //load Final data  to Import
      if (this.exceldata?.length > 0) {
        const enterAnimationDuration = '225ms';
        const exitAnimationDuration = '225ms';
        const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
          width: '350px',
          enterAnimationDuration,
          exitAnimationDuration,
          data: {
            title: 'Are you sure?',
            message: 'Do you want to import only valid data?',
            confirmButtonText: 'Yes',
            cancelButtonText: 'No',
          },
        });
        consfirmDialogRef.afterClosed().subscribe(result => {
          if (result) {
            this.stepper.next();

            // this.exceldata= this.filelist;
            this.finalImportData = this.exceldata;
            this.finalImportData = this.finalImportData.filter((row: any) => !row.delete && row.isValid);
            this.finalImportDataSource.data = this.finalImportData;
            // console.log('load Excel data', this.finalImportDataSource.data)
            setTimeout(() => {
              this.finalImportDataSource.paginator = this.paginator2;
              this.finalImportDataSource.sort = this.sort2;

            });


          }

          else {
            this.finalImportData = null;
            this.finalImportDataSource.data = [];
          }
        })
      };

    }
    catch (error) {
      console.error('Error loading Excel file:', error);
    }

  }


  async importData() {
    try {
      if (this.finalImportData.length === 0) return;

      const pageName = this.data.pageName;
      this.toasterService.showLoader('Importing...');
      this.showLoader = true;

      // console.log("this.finalImportData", this.finalImportData);
      const transformedData = await this.mapDataToFieldNames(this.finalImportData);
      // console.log("transformedData", transformedData);

      const saveSuccess = await this.bulkimportService.saveDataAsPerPageName(pageName, transformedData);


      this.toasterService.closeLoader();
      this.showLoader = false;
      if (saveSuccess) {
        this.dialogRef.close();
        this.toasterService.success("Data Saved Successfully");
        this.showLoader = false;
      } else {
        this.toasterService.showToaster("Error occurred while saving data");
        this.showLoader = false;
      }
    } catch (error) {
      this.toasterService.closeLoader();
      console.error('Error while importing data:', error);
      this.toasterService.showToaster("An error occurred while importing the data");
      this.showLoader = false;
    }
  }

  async mapDataToFieldNames(data: any[]) {
    return await Promise.all(data.map(row => this.mapSingleRow(row)));
  }

  ///for only custom dropdown create option given but if not custom then check id exist or not if exist then only  save
  async mapSingleRow(row: any): Promise<any> {
    const rowMappedData: any = {};

    for (const [key, rule] of Object.entries(this.valrules)) {
      const validationRule = rule as any;
      const fieldName = validationRule.fieldName;

      if (!key || key === 'id') continue;
      const value = row[key];
      let validationFieldType: any = [];

      // Get foreign key collection if applicable
      if (typeof validationRule?.fieldType?.foreignKeyRefCollection === 'object') {
        const controllingValue = this.data.pageName === "tyreEntry" ? row['Location Type']?.toLowerCase() : '';
        validationFieldType = {
          fieldName: validationRule.fieldName,
          collectionRef: validationRule.fieldType.foreignKeyRefCollection?.[controllingValue],
          foreignKeyRefCollection: validationRule.fieldType.foreignKeyRefCollection?.[controllingValue]
        };
      } else {
        validationFieldType = validationRule?.fieldType;
      }

      // Handle array type    
      if (validationRule?.dataType === "Array") {
        // console.log("validationRule?.dataType === array");
        if (validationRule?.saveAsId === true) {
          const mappedIds = [];
          const val = row[key]?.toString().trim() || '';
          // console.log(val);
          const values = val.split(',').map((v: any) => v.trim());
          for (const val of values) {
            if (val) {
              const id = await this.getCachedId(val?.toString().trim().toLowerCase(), validationFieldType, this.data.pageName);
              if (id) mappedIds.push(id);
            }
          }
          rowMappedData[fieldName] = mappedIds;
        } else {
          rowMappedData[fieldName] = row[key];
        }
      }

      // Handle custom fields
      else if ((validationRule?.fieldType?.type === 'custom' || (key === "Part" && this.data.pageName === "stockInwardEntry")) && value) {
        const collection = validationRule.fieldType.collectionRef;
        const valueKey = value?.toString().trim().toUpperCase();
        let cacheKey = '';
        // if() pending add condtion for vehicle model
        cacheKey = `${collection}:${valueKey}`;

        // Check cache
        let cachedRecord = this.customFieldCache.get(cacheKey);

        if (!cachedRecord) {
          // If someone is already creating this value, wait for them
          if (!this.processingCustomFields.has(cacheKey)) {
            const processingPromise = (async () => {
              const existing = await this.bulkimportService.getDataByValue(valueKey, collection, row, fieldName);
              if (existing && existing.length > 0) return existing[0];

              const created = await this.bulkimportService.createCustomField(valueKey, collection, row, fieldName);
              if (created && created.id) {
                this.customFieldCache.set(cacheKey, created);
                this.processingCustomFields.delete(cacheKey);
                return created;
              } else {
                this.processingCustomFields.delete(cacheKey);
                return null;
              }
            })();

            this.processingCustomFields.set(cacheKey, processingPromise);
          }

          cachedRecord = await this.processingCustomFields.get(cacheKey);
          if (cachedRecord) {
            this.customFieldCache.set(cacheKey, cachedRecord);
          } else {
            //  rowMappedData[fieldName + "_Exist"] = false;
            rowMappedData[fieldName] = null;
            continue;
          }
        }

        //  rowMappedData[fieldName + "_Exist"] = true;
        rowMappedData[fieldName] = validationRule.saveAsId === true ? cachedRecord.id : valueKey;
      }

      // Handle normal FK lookup
      else if (validationRule?.saveAsId === true && value && validationRule?.dataType != 'Array') {
        rowMappedData[fieldName] = await this.getCachedId(value?.toString().trim().toLowerCase(), validationFieldType, this.data.pageName);
      }

      // Regular fields
      else {
        if (validationRule?.dataType === 'boolean') {
          rowMappedData[fieldName] =
            value === true ||
            value?.toString().trim().toLowerCase() === 'true' ||
            value?.toString().trim().toLowerCase() === 'yes';
        } else {
          rowMappedData[fieldName] = value ?? null;
        }
      }

    }

    return rowMappedData;
  }


  async getCachedId(value: string, type: any, pageName: string) {
    const key = `${type?.collectionRef}:${value}`;
    if (this.idCache.has(key)) return this.idCache.get(key);

    const id = await this.bulkimportService.getIdByValue(value?.toString().toLowerCase(), type, pageName);
    this.idCache.set(key, id);
    return id;
  }



  formatDate(date: any) {
    const d = new Date(date);
    return isNaN(d.getTime()) ? null : d.toLocaleDateString('en-GB'); // dd/MM/yyyy
  }
























}
import { Component, Input } from "@angular/core";
import { CheckBoxFields, FlexibleDashboardService } from "src/app/shared/services/flexibledashboard.service";

@Component({
    selector: 'app-dashboard-widgets',
    templateUrl: './dashboard-widgets.component.html',
    styleUrls: ['./dashboard-widgets.component.scss']
})
export class DashboardWidgetsComponent {
    isToggled: boolean = false;
    totalSales: boolean = true;
    totalOrders: boolean = true;
    totalCustomers: boolean = true;
    audienceOverview: boolean = true;
    visitByDay: boolean = true;
    impression: boolean = true;
    activityTimeline: boolean = true
    revenueStatus: boolean = true;
    rating: boolean = true;
    livevisitOnSales: boolean = true
    salesByLocation: boolean = true;
    newCustomers: boolean = true;
    recentOrders: boolean = true;
    teamMembersList: boolean = true;
    bestSellingProduct: boolean = true;
    toggleVehicle:boolean=true;
    toggleInspection:boolean=true;
    toggleIssues:boolean=true;
    toggleService:boolean=true;
    totalVehiclebackground:string="primary";
    toggleInspectionbackground:string="primary";
    toggleIssuebackground:string="primary";
    toggleServicesbackground:string="primary";

    constructor(private flexibleDashboardService: FlexibleDashboardService) { 
      this.flexibleDashboardService.isToggled$.subscribe((isToggled: boolean)=>{
        this.isToggled=isToggled;
      })
    }
    toggleTotalSales() {
        this.totalSales = !this.totalSales;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.totalSales,
            typeOfWidget: 'ecommerce-sales'
        }
        if(this.totalSales==false && this.totalOrders==false&& this.totalCustomers==false){
            this.toggleVehicle=false
        }
        else if(this.totalSales==true && this.totalOrders==true&& this.totalCustomers==true&& this.totalVehiclebackground=="warn"){
            this.totalVehiclebackground="primary";
            this.toggleVehicle=true;
        }
        else if(this.totalSales==false && this.totalVehiclebackground=="primary"){
            this.totalVehiclebackground="warn";
            this.toggleVehicle=true;
        }  
        else{
            this.toggleVehicle=true;
        } 
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleTotalOrders() {
        this.totalOrders = !this.totalOrders;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.totalOrders,
            typeOfWidget: 'ecommerce-totalorders'
        }
        if(this.totalSales==false && this.totalOrders==false&& this.totalCustomers==false){
            this.toggleVehicle=false
        }
        else if(this.totalSales==true && this.totalOrders==true&& this.totalCustomers==true&& this.totalVehiclebackground=="warn"){
            this.totalVehiclebackground="primary";
            this.toggleVehicle=true
        }
        else if(this.totalOrders==false && this.totalVehiclebackground=="primary"){
            this.totalVehiclebackground="warn";
            this.toggleVehicle=true
        }   
        else{
            this.toggleVehicle=true;
        } 
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleTotalCustomers() {
        this.totalCustomers = !this.totalCustomers;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.totalCustomers,
            typeOfWidget: 'ecommerce-totalcustomers'
        }
        if(this.totalSales==false && this.totalOrders==false&& this.totalCustomers==false){
            this.toggleVehicle=false
        }
        else if(this.totalSales==true && this.totalOrders==true&& this.totalCustomers==true&& this.totalVehiclebackground=="warn"){
            this.totalVehiclebackground="primary";
            this.toggleVehicle=true
        }
        else if(this.totalCustomers==false && this.totalVehiclebackground=="primary"){
            this.totalVehiclebackground="warn";
            this.toggleVehicle=true
        }    
        else{
            this.toggleVehicle=true;
        } 
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleVehicles() {
        this.toggleVehicle=!this.toggleVehicle;
        this.toggleTotalSales();
        this.toggleTotalOrders();
        this.toggleTotalCustomers();
    }

    toggleAudienceOverview() {
        this.audienceOverview = !this.audienceOverview;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.audienceOverview,
            typeOfWidget: 'audience-overview'
        }
        if(this.audienceOverview==false && this.visitByDay==false&& this.impression==false && this.activityTimeline==false){
            this.toggleInspection=false
        }
        else if(this.audienceOverview==true && this.visitByDay==true&& this.impression==true && this.activityTimeline==true&& this.toggleInspectionbackground=="warn"){
            this.toggleInspectionbackground="primary";
            this.toggleInspection=true
        }
        else if(this.audienceOverview==false && this.toggleInspectionbackground=="primary"){
            this.toggleInspectionbackground="warn";
            this.toggleInspection=true
        }    
        else{
            this.toggleInspection=true;
        } 
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleVisitByDays() {
        this.visitByDay = !this.visitByDay;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.visitByDay,
            typeOfWidget: 'visits-by-day'
        }
        if(this.audienceOverview==false && this.visitByDay==false&& this.impression==false && this.activityTimeline==false){
            this.toggleInspection=false
        }
        else if(this.audienceOverview==true && this.visitByDay==true&& this.impression==true && this.activityTimeline==true&& this.toggleInspectionbackground=="warn"){
            this.toggleInspectionbackground="primary";
            this.toggleInspection=true
        }
        else if(this.visitByDay==false && this.toggleInspectionbackground=="primary"){
            this.toggleInspectionbackground="warn";
            this.toggleInspection=true
        }    
        else{
            this.toggleInspection=true;
        } 
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleImpressions() {
        this.impression = !this.impression;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.impression,
            typeOfWidget: 'ecommerce-impressions'
        }
        if(this.audienceOverview==false && this.visitByDay==false&& this.impression==false && this.activityTimeline==false){
            this.toggleInspection=false
        }
        else if(this.audienceOverview==true && this.visitByDay==true&& this.impression==true && this.activityTimeline==true&& this.toggleInspectionbackground=="warn"){
            this.toggleInspectionbackground="primary";
            this.toggleInspection=true
        }
        else if(this.impression==false && this.toggleInspectionbackground=="primary"){
            this.toggleInspectionbackground="warn";
            this.toggleInspection=true
        }    
        else{
            this.toggleInspection=true;
        } 
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleActivityTimeline() {
        this.activityTimeline = !this.activityTimeline;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.activityTimeline,
            typeOfWidget: 'ecommerce-activity-timeline'
        }
        if(this.audienceOverview==false && this.visitByDay==false&& this.impression==false && this.activityTimeline==false){
            this.toggleInspection=false
        }
        else if(this.audienceOverview==true && this.visitByDay==true&& this.impression==true && this.activityTimeline==true&& this.toggleInspectionbackground=="warn"){
            this.toggleInspectionbackground="primary";
            this.toggleInspection=true
        }
        else if(this.activityTimeline==false && this.toggleInspectionbackground=="primary"){
            this.toggleInspectionbackground="warn";
            this.toggleInspection=true
        }    
        else{
            this.toggleInspection=true;
        } 
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }

    toggleInspections(){
       this.toggleInspection=!this.toggleInspection;
       this.toggleAudienceOverview();
       this.toggleVisitByDays();
       this.toggleImpressions();
       this.toggleActivityTimeline();
    }

    toggleRevenueStatus() {
        this.revenueStatus = !this.revenueStatus;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.revenueStatus,
            typeOfWidget: 'revenue-status'
        }
        if(this.revenueStatus==false && this.rating==false&& this.livevisitOnSales==false && this.salesByLocation==false){
            this.toggleIssues=false
        }
        else if(this.revenueStatus==true && this.rating==true&& this.livevisitOnSales==true && this.salesByLocation==true&& this.toggleIssuebackground=="warn"){
            this.toggleIssuebackground="primary";
            this.toggleIssues=true
        }
        else if(this.revenueStatus==false && this.toggleIssuebackground=="primary"){
            this.toggleIssuebackground="warn";
            this.toggleIssues=true
        }    
        else{
            this.toggleIssues=true;
        } 
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleRatings() {
        this.rating = !this.rating;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.rating,
            typeOfWidget: 'ecommerce-ratings'
        }
        if(this.revenueStatus==false && this.rating==false&& this.livevisitOnSales==false && this.salesByLocation==false){
            this.toggleIssues=false
        }
        else if(this.revenueStatus==true && this.rating==true&& this.livevisitOnSales==true && this.salesByLocation==true&& this.toggleIssuebackground=="warn"){
            this.toggleIssuebackground="primary";
            this.toggleIssues=true
        }
        else if(this.rating==false && this.toggleIssuebackground=="primary"){
            this.toggleIssuebackground="warn";
            this.toggleIssues=true
        }    
        else{
            this.toggleIssues=true;
        } 
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleLiveVisitOnSales() {
        this.livevisitOnSales = !this.livevisitOnSales;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.livevisitOnSales,
            typeOfWidget: 'live-visits-on-our-site'
        }
        if(this.revenueStatus==false && this.rating==false&& this.livevisitOnSales==false && this.salesByLocation==false){
            this.toggleIssues=false
        }
        else if(this.revenueStatus==true && this.rating==true&& this.livevisitOnSales==true && this.salesByLocation==true&& this.toggleIssuebackground=="warn"){
            this.toggleIssuebackground="primary";
            this.toggleIssues=true
        }
        else if(this.livevisitOnSales==false && this.toggleIssuebackground=="primary"){
            this.toggleIssuebackground="warn";
            this.toggleIssues=true
        }    
        else{
            this.toggleIssues=true;
        } 
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleSalesByLocation() {
        this.salesByLocation = !this.salesByLocation;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.salesByLocation,
            typeOfWidget: 'sales-by-locations'
        }
        if(this.revenueStatus==false && this.rating==false&& this.livevisitOnSales==false && this.salesByLocation==false){
            this.toggleIssues=false
        }
        else if(this.revenueStatus==true && this.rating==true&& this.livevisitOnSales==true && this.salesByLocation==true&& this.toggleIssuebackground=="warn"){
            this.toggleIssuebackground="primary";
            this.toggleIssues=true
        }
        else if(this.salesByLocation==false && this.toggleIssuebackground=="primary"){
            this.toggleIssuebackground="warn";
            this.toggleIssues=true
        }    
        else{
            this.toggleIssues=true;
        } 
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }

    toggleIssue(){
      this.toggleIssues=!this.toggleIssues;
      this.toggleRevenueStatus()
      this.toggleRatings();
      this.toggleLiveVisitOnSales();
      this.toggleSalesByLocation();
    }

    toggleNewCustomers() {
        this.newCustomers = !this.newCustomers;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.newCustomers,
            typeOfWidget: 'new-customers'
        }
        if(this.newCustomers==false && this.recentOrders==false&& this.bestSellingProduct==false && this.teamMembersList==false){
            this.toggleService=false
        }
        else if(this.newCustomers==true && this.recentOrders==true&& this.bestSellingProduct==true && this.teamMembersList==true&& this.toggleServicesbackground=="warn"){
            this.toggleServicesbackground="primary";
            this.toggleService=true
        }
        else if(this.newCustomers==false && this.toggleServicesbackground=="primary"){
            this.toggleServicesbackground="warn";
            this.toggleService=true
        }    
        else{
            this.toggleService=true;
        } 
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleRecentOrders() {
        this.recentOrders = !this.recentOrders;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.recentOrders,
            typeOfWidget: 'recent-orders'
        }
        if(this.newCustomers==false && this.recentOrders==false&& this.bestSellingProduct==false && this.teamMembersList==false){
            this.toggleService=false
        }
        else if(this.newCustomers==true && this.recentOrders==true&& this.bestSellingProduct==true && this.teamMembersList==true&& this.toggleServicesbackground=="warn"){
            this.toggleServicesbackground="primary";
            this.toggleService=true
        }
        else if(this.recentOrders==false && this.toggleServicesbackground=="primary"){
            this.toggleServicesbackground="warn";
            this.toggleService=true
        }    
        else{
            this.toggleService=true;
        } 
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleTeamMembersList() {
        this.teamMembersList = !this.teamMembersList;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.teamMembersList,
            typeOfWidget: 'team-members-list'
        }
        if(this.newCustomers==false && this.recentOrders==false&& this.bestSellingProduct==false && this.teamMembersList==false){
            this.toggleService=false
        }
        else if(this.newCustomers==true && this.recentOrders==true&& this.bestSellingProduct==true && this.teamMembersList==true&& this.toggleServicesbackground=="warn"){
            this.toggleServicesbackground="primary";
            this.toggleService=true
        }
        else if(this.teamMembersList==false && this.toggleServicesbackground=="primary"){
            this.toggleServicesbackground="warn";
            this.toggleService=true
        }    
        else{
            this.toggleService=true;
        } 
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleBuySellingProducts() {
        this.bestSellingProduct = !this.bestSellingProduct;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.bestSellingProduct,
            typeOfWidget: 'best-selling-products'
        }
        if(this.newCustomers==false && this.recentOrders==false&& this.bestSellingProduct==false && this.teamMembersList==false){
            this.toggleService=false
        }
        else if(this.newCustomers==true && this.recentOrders==true&& this.bestSellingProduct==true && this.teamMembersList==true&& this.toggleServicesbackground=="warn"){
            this.toggleServicesbackground="primary";
            this.toggleService=true
        }
        else if(this.bestSellingProduct==false && this.toggleServicesbackground=="primary"){
            this.toggleServicesbackground="warn";
            this.toggleService=true
        }    
        else{
            this.toggleService=true;
        } 
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }

    toggleServices(){
        this.toggleService= !this.toggleService;
        this.toggleNewCustomers();
        this.toggleRecentOrders();
        this.toggleTeamMembersList();
        this.toggleBuySellingProducts();
    }

    toggle() {
        this.flexibleDashboardService.toggle();
      }
    
    toggleAllVehicles(){

      }
}
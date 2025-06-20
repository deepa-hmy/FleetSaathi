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

    constructor(private flexibleDashboardService: FlexibleDashboardService) { 
      this.flexibleDashboardService.isToggled$.subscribe(isToggled=>{
        this.isToggled=isToggled;
      })
    }
    toggleTotalSales() {
        this.totalSales = !this.totalSales;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.totalSales,
            typeOfWidget: 'ecommerce-sales'
        }
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleTotalOrders() {
        this.totalOrders = !this.totalOrders;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.totalOrders,
            typeOfWidget: 'ecommerce-totalorders'
        }
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleTotalCustomers() {
        this.totalCustomers = !this.totalCustomers;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.totalCustomers,
            typeOfWidget: 'ecommerce-totalcustomers'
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
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleVisitByDays() {
        this.visitByDay = !this.visitByDay;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.visitByDay,
            typeOfWidget: 'visits-by-day'
        }
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleImpressions() {
        this.impression = !this.impression;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.impression,
            typeOfWidget: 'ecommerce-impressions'
        }
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleActivityTimeline() {
        this.activityTimeline = !this.activityTimeline;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.activityTimeline,
            typeOfWidget: 'ecommerce-activity-timeline'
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
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleRatings() {
        this.rating = !this.rating;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.rating,
            typeOfWidget: 'ecommerce-ratings'
        }
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleLiveVisitOnSales() {
        this.livevisitOnSales = !this.livevisitOnSales;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.livevisitOnSales,
            typeOfWidget: 'live-visits-on-our-site'
        }
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleSalesByLocation() {
        this.salesByLocation = !this.salesByLocation;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.salesByLocation,
            typeOfWidget: 'sales-by-locations'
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
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleRecentOrders() {
        this.recentOrders = !this.recentOrders;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.recentOrders,
            typeOfWidget: 'recent-orders'
        }
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleTeamMembersList() {
        this.teamMembersList = !this.teamMembersList;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.teamMembersList,
            typeOfWidget: 'team-members-list'
        }
        this.flexibleDashboardService.updateDashboard(checkBoxFields)
    }
    toggleBuySellingProducts() {
        this.bestSellingProduct = !this.bestSellingProduct;
        const checkBoxFields: CheckBoxFields = {
            isChecked: this.bestSellingProduct,
            typeOfWidget: 'best-selling-products'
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
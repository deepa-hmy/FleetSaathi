import { NgModule } from '@angular/core';
import { NavigationEnd, Router, RouterModule, Routes } from '@angular/router';
import { CalendarComponent } from './components/apps/calendar/calendar.component';
import { ChatComponent } from './components/apps/chat/chat.component';
import { ContactsComponent } from './components/apps/contacts/contacts.component';
import { ComposeEmailComponent } from './components/apps/email/compose-email/compose-email.component';
import { EmailComponent } from './components/apps/email/email.component';
import { ReadEmailComponent } from './components/apps/email/read-email/read-email.component';
import { FileManagerComponent } from './components/apps/file-manager/file-manager.component';
import { FmAssetsComponent } from './components/apps/file-manager/fm-assets/fm-assets.component';
import { FmDocumentsComponent } from './components/apps/file-manager/fm-documents/fm-documents.component';
import { FmMediaComponent } from './components/apps/file-manager/fm-media/fm-media.component';
import { FmPersonalComponent } from './components/apps/file-manager/fm-personal/fm-personal.component';
import { FmProjectsComponent } from './components/apps/file-manager/fm-projects/fm-projects.component';
import { FmRecentFilesComponent } from './components/apps/file-manager/fm-recent-files/fm-recent-files.component';
import { FmTemplatesComponent } from './components/apps/file-manager/fm-templates/fm-templates.component';
import { TaskDetailsComponent } from './components/apps/to-do-list/task-details/task-details.component';
import { ToDoListComponent } from './components/apps/to-do-list/to-do-list.component';
import { ConfirmMailComponent } from './components/authentication/confirm-mail/confirm-mail.component';
import { ForgotPasswordComponent } from './components/authentication/forgot-password/forgot-password.component';
import { LockScreenComponent } from './components/authentication/lock-screen/lock-screen.component';
import { LoginComponent } from './components/authentication/login/login.component';
import { LogoutComponent } from './components/authentication/logout/logout.component';
import { RegisterComponent } from './components/authentication/register/register.component';
import { ResetPasswordComponent } from './components/authentication/reset-password/reset-password.component';
import { SigninSignupComponent } from './components/authentication/signin-signup/signin-signup.component';
import { ApexchartsComponent } from './components/charts/apexcharts/apexcharts.component';
import { ChartjsComponent } from './components/charts/chartjs/chartjs.component';
import { EchartsComponent } from './components/charts/echarts/echarts.component';
import { GaugeComponent } from './components/charts/gauge/gauge.component';
import { InternalErrorComponent } from './components/common/internal-error/internal-error.component';
import { NotFoundComponent } from './components/common/not-found/not-found.component';
import { MemberProfileComponent } from './components/contact-list/member-profile/member-profile.component';
import { MembersGridComponent } from './components/contact-list/members-grid/members-grid.component';
import { MembersGrid2Component } from './components/contact-list/members-grid2/members-grid2.component';
import { MembersListComponent } from './components/contact-list/members-list/members-list.component';
import { CourseDetailsComponent } from './components/courses/course-details/course-details.component';
import { CoursesComponent } from './components/courses/courses.component';
import { LessonPreviewComponent } from './components/courses/lesson-preview/lesson-preview.component';
import { AnalyticsComponent } from './components/dashboard/analytics/analytics.component';
import { EcommerceComponent } from './components/dashboard/ecommerce/ecommerce.component';
import { LmsCoursesComponent } from './components/dashboard/lms-courses/lms-courses.component';
import { ProjectManagementComponent } from './components/dashboard/project-management/project-management.component';
import { AdvancedFormComponent } from './components/forms/advanced-form/advanced-form.component';
import { BasicFormComponent } from './components/forms/basic-form/basic-form.component';
import { EditorsComponent } from './components/forms/editors/editors.component';
import { FileUploaderComponent } from './components/forms/file-uploader/file-uploader.component';
import { WizardFormComponent } from './components/forms/wizard-form/wizard-form.component';
import { InvoiceDetailsComponent } from './components/invoice/invoice-details/invoice-details.component';
import { InvoiceComponent } from './components/invoice/invoice.component';
import { AccountComponent } from './components/pages/account/account.component';
import { AnalyticsCustomersComponent } from './components/pages/analytics-customers/analytics-customers.component';
import { AnalyticsReportsComponent } from './components/pages/analytics-reports/analytics-reports.component';
import { BlankPageComponent } from './components/pages/blank-page/blank-page.component';
import { ConnectionsComponent } from './components/pages/connections/connections.component';
import { CreateProductComponent } from './components/pages/ecommerce/create-product/create-product.component';
import { ProductDetailsComponent } from './components/pages/ecommerce/product-details/product-details.component';
import { ProductSellersComponent } from './components/pages/ecommerce/product-sellers/product-sellers.component';
import { ProductsCartComponent } from './components/pages/ecommerce/products-cart/products-cart.component';
import { ProductsCheckoutComponent } from './components/pages/ecommerce/products-checkout/products-checkout.component';
import { ProductsCustomersComponent } from './components/pages/ecommerce/products-customers/products-customers.component';
import { ProductsOrderDetailsComponent } from './components/pages/ecommerce/products-order-details/products-order-details.component';
import { ProductsOrdersComponent } from './components/pages/ecommerce/products-orders/products-orders.component';
import { ProductsComponent } from './components/pages/ecommerce/products/products.component';
import { FaqComponent } from './components/pages/faq/faq.component';
import { GalleryComponent } from './components/pages/gallery/gallery.component';
import { FlaticonComponent } from './components/pages/icons/flaticon/flaticon.component';
import { MaterialIconsComponent } from './components/pages/icons/material-icons/material-icons.component';
import { MaterialSymbolsComponent } from './components/pages/icons/material-symbols/material-symbols.component';
import { RemixiconComponent } from './components/pages/icons/remixicon/remixicon.component';
import { MapsComponent } from './components/pages/maps/maps.component';
import { NotificationsComponent } from './components/pages/notifications/notifications.component';
import { PricingComponent } from './components/pages/pricing/pricing.component';
import { PrivacyPolicyComponent } from './components/pages/privacy-policy/privacy-policy.component';
import { ProfileComponent } from './components/pages/profile/profile.component';
import { SearchComponent } from './components/pages/search/search.component';
import { SecurityComponent } from './components/pages/security/security.component';
import { TermsConditionsComponent } from './components/pages/terms-conditions/terms-conditions.component';
import { TestimonialsComponent } from './components/pages/testimonials/testimonials.component';
import { TimelineComponent } from './components/pages/timeline/timeline.component';
import { PClientsComponent } from './components/projects/p-clients/p-clients.component';
import { PKanbanBoardComponent } from './components/projects/p-kanban-board/p-kanban-board.component';
import { PTasksComponent } from './components/projects/p-tasks/p-tasks.component';
import { PTeamComponent } from './components/projects/p-team/p-team.component';
import { PUsersComponent } from './components/projects/p-users/p-users.component';
import { ProjectCreateComponent } from './components/projects/project-create/project-create.component';
import { ProjectsComponent } from './components/projects/projects.component';
import { BasicTableComponent } from './components/tables/basic-table/basic-table.component';
import { DataTableComponent } from './components/tables/data-table/data-table.component';
import { AccordionComponent } from './components/ui-kit/accordion/accordion.component';
import { AlertsComponent } from './components/ui-kit/alerts/alerts.component';
import { AutocompleteComponent } from './components/ui-kit/autocomplete/autocomplete.component';
import { AvatarsComponent } from './components/ui-kit/avatars/avatars.component';
import { BadgesComponent } from './components/ui-kit/badges/badges.component';
import { BreadcrumbComponent } from './components/ui-kit/breadcrumb/breadcrumb.component';
import { ButtonToggleComponent } from './components/ui-kit/button-toggle/button-toggle.component';
import { ButtonsComponent } from './components/ui-kit/buttons/buttons.component';
import { CardsComponent } from './components/ui-kit/cards/cards.component';
import { CarouselsComponent } from './components/ui-kit/carousels/carousels.component';
import { CheckboxComponent } from './components/ui-kit/checkbox/checkbox.component';
import { ChipsComponent } from './components/ui-kit/chips/chips.component';
import { ColorPickerComponent } from './components/ui-kit/color-picker/color-picker.component';
import { DatepickerComponent } from './components/ui-kit/datepicker/datepicker.component';
import { DialogComponent } from './components/ui-kit/dialog/dialog.component';
import { DividerComponent } from './components/ui-kit/divider/divider.component';
import { DragDropComponent } from './components/ui-kit/drag-drop/drag-drop.component';
import { ExpansionComponent } from './components/ui-kit/expansion/expansion.component';
import { FormFieldComponent } from './components/ui-kit/form-field/form-field.component';
import { GridComponent } from './components/ui-kit/grid/grid.component';
import { ImagesComponent } from './components/ui-kit/images/images.component';
import { InputComponent } from './components/ui-kit/input/input.component';
import { ListComponent } from './components/ui-kit/list/list.component';
import { ListboxComponent } from './components/ui-kit/listbox/listbox.component';
import { MenusComponent } from './components/ui-kit/menus/menus.component';
import { PaginationComponent } from './components/ui-kit/pagination/pagination.component';
import { ProgressBarComponent } from './components/ui-kit/progress-bar/progress-bar.component';
import { RadioComponent } from './components/ui-kit/radio/radio.component';
import { SelectComponent } from './components/ui-kit/select/select.component';
import { SidenavComponent } from './components/ui-kit/sidenav/sidenav.component';
import { SlideToggleComponent } from './components/ui-kit/slide-toggle/slide-toggle.component';
import { SliderComponent } from './components/ui-kit/slider/slider.component';
import { SnackbarComponent } from './components/ui-kit/snackbar/snackbar.component';
import { SpacingComponent } from './components/ui-kit/spacing/spacing.component';
import { StepperComponent } from './components/ui-kit/stepper/stepper.component';
import { TableComponent } from './components/ui-kit/table/table.component';
import { TabsComponent } from './components/ui-kit/tabs/tabs.component';
import { ToolbarComponent } from './components/ui-kit/toolbar/toolbar.component';
import { TooltipComponent } from './components/ui-kit/tooltip/tooltip.component';
import { TreeComponent } from './components/ui-kit/tree/tree.component';
import { TypographyComponent } from './components/ui-kit/typography/typography.component';
import { VideosComponent } from './components/ui-kit/videos/videos.component';
import { AppComponent } from './app.component';
import { AuthGuard } from './shared/guards/auth.guard';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { SharedDashboardComponent } from './components/dashboard/shared-dashboard/shared-dashboard.component';
import { RolesComponent } from './modules/authorization/roles/roles.component';
import { ImportExportComponent } from './modules/import-export/import-export.component';
import { ChangePasswordComponent } from './modules/authentication/change-password/change-password.component';
import { MaintenanceCostAnalysisReportComponent } from './modules/report/maintenance-cost-analysis-report/maintenance-cost-analysis-report.component';
//TODO: '' path should go to a loading component
const routes: Routes = [
  { path: '', component: AppComponent },
  // {
  //   path: 'dashboard',
  //   component: DashboardComponent,
  //   canActivate: [AuthGuard],
  // },
  {
    path: 'profile',
    component: ProfileComponent,
    canActivate: [AuthGuard],
  },
  { path: 'change-password', component: ChangePasswordComponent, canActivate: [AuthGuard], },

  // {
  //   path:'shareddashboard',
  //   component:SharedDashboardComponent,
  //   canActivate:[AuthGuard]
  // },
  // { path: 'analytics', component: AnalyticsComponent },
  // { path: 'project-management', component: ProjectManagementComponent },
  // { path: 'lms-courses', component: LmsCoursesComponent },
  // { path: 'chat', component: ChatComponent },
  // { path: 'email', component: EmailComponent },
  // { path: 'email/read', component: ReadEmailComponent },
  // { path: 'email/compose', component: ComposeEmailComponent },
  // { path: 'file-manager', component: FileManagerComponent },
  // { path: 'file-manager/assets', component: FmAssetsComponent },
  // { path: 'file-manager/projects', component: FmProjectsComponent },
  // { path: 'file-manager/personal', component: FmPersonalComponent },
  // { path: 'file-manager/templates', component: FmTemplatesComponent },
  // { path: 'file-manager/documents', component: FmDocumentsComponent },
  // { path: 'file-manager/media', component: FmMediaComponent },
  // { path: 'file-manager/recent-files', component: FmRecentFilesComponent },
  // { path: 'to-do-list', component: ToDoListComponent },
  // { path: 'task-details', component: TaskDetailsComponent },
  // { path: 'calendar', component: CalendarComponent },
  // { path: 'contacts', component: ContactsComponent },
  // { path: 'invoice', component: InvoiceComponent },
  // { path: 'invoice-details', component: InvoiceDetailsComponent },
  // { path: 'members-grid', component: MembersGridComponent },
  // { path: 'members-grid-2', component: MembersGrid2Component },
  // { path: 'members-list', component: MembersListComponent },
  // { path: 'member-profile', component: MemberProfileComponent },
  // { path: 'projects', component: ProjectsComponent },
  // { path: 'projects/clients', component: PClientsComponent },
  // { path: 'projects/team', component: PTeamComponent },
  // { path: 'projects/kanban-board', component: PKanbanBoardComponent },
  // { path: 'projects/tasks', component: PTasksComponent },
  // { path: 'projects/users', component: PUsersComponent },
  // { path: 'projects/project-create', component: ProjectCreateComponent },
  // { path: 'courses', component: CoursesComponent },
  // { path: 'course-details', component: CourseDetailsComponent },
  // { path: 'lesson-preview', component: LessonPreviewComponent },
  // { path: 'analytics/customers', component: AnalyticsCustomersComponent },
  // { path: 'analytics/reports', component: AnalyticsReportsComponent },
  // { path: 'ecommerce/products', component: ProductsComponent },
  // { path: 'ecommerce/product-details', component: ProductDetailsComponent },
  // { path: 'ecommerce/create', component: CreateProductComponent },
  // { path: 'ecommerce/orders', component: ProductsOrdersComponent },
  // { path: 'ecommerce/order-details', component: ProductsOrderDetailsComponent },
  // { path: 'ecommerce/customers', component: ProductsCustomersComponent },
  // { path: 'ecommerce/cart', component: ProductsCartComponent },
  // { path: 'ecommerce/checkout', component: ProductsCheckoutComponent },
  // { path: 'ecommerce/sellers', component: ProductSellersComponent },
  // { path: 'ui-kit/buttons', component: ButtonsComponent },
  // { path: 'ui-kit/alerts', component: AlertsComponent },
  // { path: 'ui-kit/avatars', component: AvatarsComponent },
  // { path: 'ui-kit/badges', component: BadgesComponent },
  // { path: 'ui-kit/cards', component: CardsComponent },
  // { path: 'ui-kit/carousels', component: CarouselsComponent },
  // { path: 'ui-kit/menus', component: MenusComponent },
  // { path: 'ui-kit/grid', component: GridComponent },
  // { path: 'ui-kit/images', component: ImagesComponent },
  // { path: 'ui-kit/list', component: ListComponent },
  // { path: 'ui-kit/autocomplete', component: AutocompleteComponent },
  // { path: 'ui-kit/checkbox', component: CheckboxComponent },
  // { path: 'ui-kit/radio', component: RadioComponent },
  // { path: 'ui-kit/button-toggle', component: ButtonToggleComponent },
  // { path: 'ui-kit/chips', component: ChipsComponent },
  // { path: 'ui-kit/datepicker', component: DatepickerComponent },
  // { path: 'ui-kit/divider', component: DividerComponent },
  // { path: 'ui-kit/expansion', component: ExpansionComponent },
  // { path: 'ui-kit/form-field', component: FormFieldComponent },
  // { path: 'ui-kit/input', component: InputComponent },
  // { path: 'ui-kit/pagination', component: PaginationComponent },
  // { path: 'ui-kit/progress-bar', component: ProgressBarComponent },
  // { path: 'ui-kit/select', component: SelectComponent },
  // { path: 'ui-kit/sidenav', component: SidenavComponent },
  // { path: 'ui-kit/slide-toggle', component: SlideToggleComponent },
  // { path: 'ui-kit/slider', component: SliderComponent },
  // { path: 'ui-kit/snackbar', component: SnackbarComponent },
  // { path: 'ui-kit/toolbar', component: ToolbarComponent },
  // { path: 'ui-kit/tooltip', component: TooltipComponent },
  // { path: 'ui-kit/tree', component: TreeComponent },
  // { path: 'ui-kit/tabs', component: TabsComponent },
  // { path: 'ui-kit/stepper', component: StepperComponent },
  // { path: 'ui-kit/accordion', component: AccordionComponent },
  // { path: 'ui-kit/listbox', component: ListboxComponent },
  // { path: 'ui-kit/breadcrumb', component: BreadcrumbComponent },
  // { path: 'ui-kit/table', component: TableComponent },
  // { path: 'ui-kit/drag-drop', component: DragDropComponent },
  // { path: 'ui-kit/color-picker', component: ColorPickerComponent },
  // { path: 'ui-kit/dialog', component: DialogComponent },
  // { path: 'ui-kit/typography', component: TypographyComponent },
  // { path: 'ui-kit/spacing', component: SpacingComponent },
  // { path: 'ui-kit/videos', component: VideosComponent },
  // { path: 'icons/flaticon', component: FlaticonComponent },
  // { path: 'icons/remixicon', component: RemixiconComponent },
  // { path: 'icons/material-symbols', component: MaterialSymbolsComponent },
  // { path: 'icons/material', component: MaterialIconsComponent },
  // { path: 'charts/apexcharts', component: ApexchartsComponent },
  // { path: 'charts/echarts', component: EchartsComponent },
  // { path: 'charts/chartjs', component: ChartjsComponent },
  // { path: 'charts/gauge', component: GaugeComponent },
  // { path: 'maps', component: MapsComponent },
  // { path: 'tables/basic', component: BasicTableComponent },
  // { path: 'tables/data', component: DataTableComponent },
  // { path: 'forms/basic', component: BasicFormComponent },
  // { path: 'forms/wizard', component: WizardFormComponent },
  // { path: 'forms/advanced', component: AdvancedFormComponent },
  // { path: 'forms/editors', component: EditorsComponent },
  // { path: 'forms/file-uploader', component: FileUploaderComponent },
  // { path: 'profile', component: ProfileComponent },
  // { path: 'account', component: AccountComponent },
  // { path: 'security', component: SecurityComponent },
  // { path: 'connections', component: ConnectionsComponent },
  // { path: 'privacy-policy', component: PrivacyPolicyComponent },
  // { path: 'terms-conditions', component: TermsConditionsComponent },
  // { path: 'pricing', component: PricingComponent },
  // { path: 'timeline', component: TimelineComponent },
  // { path: 'faq', component: FaqComponent },
  // { path: 'gallery', component: GalleryComponent },
  // { path: 'notifications', component: NotificationsComponent },
  // { path: 'testimonials', component: TestimonialsComponent },
  // { path: 'search', component: SearchComponent },
  // { path: 'blank-page', component: BlankPageComponent },
  // { path: 'error-500', component: InternalErrorComponent },
  // {
  //   path: 'authentication/forgot-password',
  //   component: ForgotPasswordComponent,
  // },
  // { path: 'authentication/reset-password', component: ResetPasswordComponent },
  // { path: 'authentication/login', component: LoginComponent },
  // { path: 'authentication/register', component: RegisterComponent },
  // { path: 'authentication/signin-signup', component: SigninSignupComponent },
  // { path: 'authentication/logout', component: LogoutComponent },
  // { path: 'authentication/confirm-mail', component: ConfirmMailComponent },
  // { path: 'authentication/lock-screen', component: LockScreenComponent },
  {
    path: 'service-entry',
    loadChildren: () =>
      import(
        './modules/vehicle-service-entry/vehicle-service-entry.module'
      ).then(m => m.VehicleServiceEntryModule),
    canActivate: [AuthGuard],
  },
  {
    path: 'issue-dashboard',
    loadChildren: () =>
      import('./modules/dashboard/issue-dashboard/issue-dashboard.module').then(
        m => m.IssueDashboardModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'management-dashboard',
    loadChildren: () =>
      import(
        './modules/dashboard/management-dashboard/management-dashboard.module'
      ).then(m => m.ManagementDashboardModule),
    canActivate: [AuthGuard],
  },
  {
    path: 'service-dashboard',
    loadChildren: () =>
      import(
        './modules/dashboard/service-dashboard/service-dashboard.module'
      ).then(m => m.ServiceDashboardModule),
    canActivate: [AuthGuard],
  },
  {
    path: 'maintenance-dashboard',
    loadChildren: () =>
      import(
        './modules/dashboard/maintenance-dashboard/maintenance-dashboard.module'
      ).then(m => m.MaintenanceDashboardModule),
    canActivate: [AuthGuard],
  },
  {
    path: 'vehicle-dashboard',
    loadChildren: () =>
      import(
        './modules/dashboard/vehicle-dashboard/vehicle-dashboard.module'
      ).then(m => m.VehicleDashboardModule),
    canActivate: [AuthGuard],
  },
  {
    path: 'fuel-dashboard',
    loadChildren: () =>
      import('./modules/dashboard/fuel-dashboard/fuel-dashboard.module').then(
        m => m.FuelDashboardModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'trip-dashboard',
    loadChildren: () =>
      import('./modules/dashboard/trip-dashboard/trip-dashboard.module').then(
        m => m.TripDashboardModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'document-dashboard',
    loadChildren: () =>
      import('./modules/dashboard/document-dashboard/document-dashboard.module').then(
        m => m.DocumentDashboardModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'tyre-dashboard',
    loadChildren: () =>
      import('./modules/dashboard/tyre-dashboard/tyre-dashboard.module').then(
        m => m.TyreDashboardModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'vehicle-type-master',
    loadChildren: () =>
      import('./modules/vehicle-type-master/vehicle-type-master.module').then(
        m => m.VehicleTypeMasterModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'auth',
    loadChildren: () =>
      import('./modules/authentication/authentication.module').then(
        m => m.AuthenticationModule
      ),
  },
  {
    path: 'vehicle-register',
    loadChildren: () =>
      import('./modules/vehicle-register/vehicle-register.module').then(
        m => m.VehicleRegisterModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'company-master',
    loadChildren: () =>
      import('./modules/company-master/company-master.module').then(
        m => m.CompanyMasterModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'location-master',
    loadChildren: () =>
      import('./modules/location-master/location-master.module').then(
        m => m.LocationMasterModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'employee-master',
    loadChildren: () =>
      import('./modules/employee-master/employee-master.module').then(
        m => m.EmployeeMasterModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'vendor-master',
    loadChildren: () =>
      import('./modules/vendor-master/vendor-master.module').then(
        m => m.VendorMasterModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'labour-job-master',
    loadChildren: () =>
      import('./modules/labour-job-master/labour-job-master.module').then(
        m => m.LabourJobMasterModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'part-master',
    loadChildren: () =>
      import('./modules/part-master/part-master.module').then(
        m => m.PartMasterModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'service-category-master',
    loadChildren: () =>
      import(
        './modules/service-category-master/service-category-master.module'
      ).then(m => m.ServiceCategoryMasterModule),
    canActivate: [AuthGuard],
  },
  {
    path: 'service-item-master',
    loadChildren: () =>
      import('./modules/service-item-master/service-item-master.module').then(
        m => m.ServiceItemMasterModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'inspection-item-master',
    loadChildren: () =>
      import(
        './modules/inspection-item-master/inspection-item-master.module'
      ).then(m => m.InspectionItemMasterModule),
    canActivate: [AuthGuard],
  },
  {
    path: 'inspection-template',
    loadChildren: () =>
      import('./modules/inspection-template/inspection-template.module').then(
        m => m.InspectionTemplateModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'inspection-schedule',
    loadChildren: () =>
      import('./modules/inspection-schedule/inspection-schedule.module').then(
        m => m.InspectionScheuleModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'inspection-entry',
    loadChildren: () =>
      import('./modules/inspections-entry/inspections-entry.module').then(
        m => m.InspectionsEntryModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'maintenance-template',
    loadChildren: () =>
      import('./modules/maintenance-template/maintenance-template.module').then(
        m => m.MaintenanceTemplateModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'service-schedule',
    loadChildren: () =>
      import('./modules/maintenance-schedule/maintenance-schedule.module').then(
        m => m.MaintenanceScheduleModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'fuel-statement-upload',
    loadChildren: () =>
      import('./modules/fuel-statement-upload/fuel-statement-upload.module').then(
        m => m.FuelStatementUploadModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'petro-card',
    loadChildren: () =>
      import('./modules/petro-card/petro-card.module').then(
        m => m.PetroCardModule
      ),
    canActivate: [AuthGuard],
  },
  { path: 'fast-tag', loadChildren: () => import('./modules/fast-tag/fast-tag.module').then(m => m.FastTagModule), canActivate: [AuthGuard], },
  {
    path: 'petrocard-recharge',
    loadChildren: () =>
      import('./modules/petro-card-recharge/petro-card-recharge.module').then(
        m => m.PetroCardRechargeModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'assign-petro-card',
    loadChildren: () =>
      import('./modules/assign-petro-card/assign-petro-card.module').then(
        m => m.AssignPetroCardModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'fuel-entry',
    loadChildren: () =>
      import('./modules/fuel-entry/fuel-entry.module').then(
        m => m.FuelEntryModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'charging-entry',
    loadChildren: () =>
      import('./modules/charging-entry/charging-entry.module').then(
        m => m.ChargingEntryModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'report-issue-entry',
    loadChildren: () =>
      import('./modules/report-issue-entry/report-issue-entry.module').then(
        m => m.ReportIssueEntryModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'report',
    loadChildren: () =>
      import('./modules/report/report.module').then(m => m.ReportModule),
    canActivate: [AuthGuard],
  },
  {
    path: 'maintenance-cost-analysis-report',
    component: MaintenanceCostAnalysisReportComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'inventory',
    loadChildren: () =>
      // import('./modules/inventory/inventory.module').then(
      import('./modules/inventory/inventory.module').then(
        m => m.InventoryModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'inventory',
    loadChildren: () =>
      import('./modules/stock-outward/inventory.module').then(
        m => m.InventoryOutwardModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'faults-tracker',
    loadChildren: () =>
      import('./modules/issue-tracker/issue-tracker.module').then(
        m => m.IssueTrackerModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'vehicle-tracker',
    loadChildren: () =>
      import('./modules/maintenance-vehicle-tracker/maintenance-vehicle-tracker.module').then(
        m => m.MaintenanceVehicleTrackerModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'faults-tracker',
    // loadChildren: () =>
    //   import('./modules/fault-tracker-entry/fault-tracker-entry.module').then(
    //     m => m.FaultEntryModule
    //   ),
    loadChildren: () =>
      import('./modules/issue-tracker/issue-tracker.module').then(
        m => m.IssueTrackerModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'document-master',
    loadChildren: () =>
      import('./modules/document-master/document-master.module').then(
        m => m.DocumentMasterModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'services',
    loadChildren: () =>
      import(
        './modules/vehicle-service-entry/vehicle-service-entry.module'
      ).then(m => m.VehicleServiceEntryModule),
    canActivate: [AuthGuard],
  },
  {
    path: 'user-profile',
    loadChildren: () =>
      import('./modules/user-profile/user-profile.module').then(
        m => m.UserProfileModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'document-renewal',
    loadChildren: () =>
      import('./modules/document-renewal/document-renewal.module').then(
        m => m.DocumentRenewalModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'document-schedule',
    loadChildren: () =>
      import('./modules/document-schedule/document-schedule.module').then(
        m => m.DocumentScheduleModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'vehicle-user-association',
    loadChildren: () =>
      import('./modules/vehicle-user-association/vehicle-user-association.module').then(
        m => m.VehicleUserAssociationModule
      ),
    canActivate: [AuthGuard],
  },
  // {
  //   path: 'document-renewal',
  //   loadChildren: () =>
  //     import('./modules/document-renewal/document-renewal.module').then(
  //       m => m.DocumentRenewalModule
  //     ),
  // },
  {
    path: 'document',
    loadChildren: () =>
      import('./modules/document/document.module').then(
        m => m.DocumentModule
      ),
    canActivate: [AuthGuard],
  },
  // {
  //   path: 'gps',
  //   loadChildren: () =>
  //     import('./modules/gps/gps.module').then(m => m.GPSModule),
  // },
  {
    path: 'users',
    loadChildren: () =>
      import('./modules/users/users.module').then(m => m.UsersModule),
  },
  {
    path: 'report',
    loadChildren: () =>
      import('./modules/report/report.module').then(m => m.ReportModule),
  },
  {
    path: 'report-list',
    loadChildren: () =>
      import('./modules/report-list/report-list.module').then(
        m => m.ReportListModule
      ),
  },
  {
    path: 'logs',
    loadChildren: () =>
      import('./shared/components/activitylog/activitylog.module').then(
        m => m.ActivityLogModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'tyre',
    loadChildren: () =>
      import('./modules/tyre/tyre.module').then(m => m.TyreModule),
  },
  {
    path: 'trip',
    loadChildren: () =>
      import('./modules/trip/trip.module').then(
        m => m.TripModule
      ),
    canActivate: [AuthGuard]
  },
  {
    path: 'notification-settings',
    loadChildren: () =>
      import('./modules/notification-settings/notification-settings.module').then(
        m => m.NotificationSettingsModule
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'document-listing',
    loadChildren: () =>
      import('./components/pages/document-listing/document-listing.module').then(
        m => m.DocumentListingModule
      ),
  },
  { path: 'authorization', loadChildren: () => import('./modules/authorization/authorization.module').then(m => m.AuthorizationModule) },
  { path: 'roles', component: RolesComponent },
  { path: 'import-export', component: ImportExportComponent },
  { path: 'fault-items', loadChildren: () => import('./modules/fault-items/fault-items.module').then(m => m.FaultItemsModule) },
  {
    path: 'role-based-auth',
    loadChildren: () =>
      import('./modules/authorization/role-based-authorization/role-based-authorization.module').then(
        m => m.RoleBasedAuthorizationModule
      ),
  },
  { path: 'out-ward-dashboard', loadChildren: () => import('./modules/dashboard/out-ward-dashboard/out-ward-dashboard.module').then(m => m.OutWardDashboardModule) },
  { path: 'petro-card-withdraw', loadChildren: () => import('./modules/petro-card-withdraw/petro-card-withdraw.module').then(m => m.PetroCardWithdrawModule) },
  { path: 'fasttag-creation', loadChildren: () => import('./modules/fasttag-creation/fasttag-creation.module').then(m => m.FasttagCreationModule) },
  { path: 'assign-fasttag', loadChildren: () => import('./modules/assign-fasttag/assign-fasttag.module').then(m => m.AssignFasttagModule) },
  { path: 'fasttag-transaction', loadChildren: () => import('./modules/fasttag-transaction/fasttag-transaction.module').then(m => m.FasttagTransactionModule) },
  { path: 'fasttag-recharge', loadChildren: () => import('./modules/fasttag-recharge/fasttag-recharge.module').then(m => m.FasttagRechargeModule) },
  { path: 'fasttag-statement-upload', loadChildren: () => import('./modules/fasttag-statement-upload/fasttag-statement-upload.module').then(m => m.FasttagStatementUploadModule) },

  // GPS Control Center route
  {
    path: 'gps',
    loadChildren: () => import('./modules/gps-control-center/gps-control-center.module')
      .then(m => m.GpsControlCenterModule)
  },

  // {
  //   path: 'import-export',
  //   loadChildren: () =>
  //     import('./modules/import-export/import-export.module').then(
  //       (m) => m.ImportExportModule
  //     ),
  // },
  // Here add new pages component
  { path: '**', component: NotFoundComponent },
  // This line will remain down from the whole pages component list
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, { scrollPositionRestoration: 'enabled', onSameUrlNavigation: 'reload' }),
  ],
  exports: [RouterModule],
})
export class AppRoutingModule {
  constructor(private router: Router) {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        localStorage.setItem('currentRoute', this.router.url);
      }
    });
  }
}

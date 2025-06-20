import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'dateFormat',
})
export class DateFormatPipe implements PipeTransform {
  transform(dateString: string): string {
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateString)) {
      // Format for 'DD/MM/YYYY'
      return dateString;
    } else if (
      /^\w{3} \w{3} \d{2} \d{4} \d{2}:\d{2}:\d{2} GMT\+\d{4} \([\w\s]+\)$/.test(
        dateString
      )
    ) {
      // return this.formatDate(dateString);
      // Format for 'Mon Oct 06 2025 00:00:00 GMT+0530 (India Standard Time)'
      const date = new Date(dateString);
      return this.formatDate(date);
      // return date.toLocaleString(); // or any other desired format
    } else {
      console.error('Invalid date format:', dateString);
      return '-';
    }
  }

  formatDate(date: Date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;
    return [day, month, year].join('/');
  }
}

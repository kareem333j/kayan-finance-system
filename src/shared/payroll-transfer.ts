import type { Inputs } from '../domain/payroll';

export const transferGroups: {id:string;label:string;keys:(keyof Inputs)[]}[] = [
  {id:'basic',label:'الراتب الأساسي',keys:['basic']},
  {id:'incentive',label:'الحافز',keys:['incentive']},
  {id:'living',label:'أيام الإعاشة',keys:['livingDays']},
  {id:'assignment',label:'التكليف (القيمة والأيام وطريقة الحساب)',keys:['assignmentMode','assignmentAmount','assignmentDays']},
  {id:'overtime',label:'أيام العمل الإضافي',keys:['overtimeDays']},
  {id:'transport',label:'المواصلات',keys:['transport']},
  {id:'other',label:'مستحقات أخرى',keys:['other']},
  {id:'advance',label:'السلف',keys:['advance']},
  {id:'absence',label:'أيام الغياب',keys:['absenceDays']},
  {id:'doubleAbsence',label:'الغياب بخصم يومين',keys:['doubleAbsenceDays']},
  {id:'delay',label:'التأخير (الكمية والوحدة)',keys:['delayQuantity','delayUnit']},
  {id:'penalties',label:'الجزاءات بمبلغ',keys:['penalties']},
  {id:'timePenalty',label:'الجزاءات بالوقت (الكمية والوحدة)',keys:['penaltyQuantity','penaltyUnit']},
  {id:'note',label:'الملاحظات / سبب الجزاء',keys:['note']},
];
export type TransferRequest={mode:'salaries'|'month';periodId:string;sourceId?:string;entryIds:string[];fields:string[];effectiveDate?:string};
export type TransferPreview={token:string;request:TransferRequest;changes:{entryId:string;employeeId:string;name:string;fieldId:string;field:string;before:string;after:string}[];skipped:{name:string;reason:string}[];count:number};

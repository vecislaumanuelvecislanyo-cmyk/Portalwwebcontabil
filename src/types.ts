export type UserRole = 'admin' | 'accountant' | 'client';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  nif: string;
  company: string;
  phone: string;
  address?: string;
  city?: string;
  position?: string;
  createdAt: any;
}

export interface Client {
  id: string;
  name: string;
  taxId: string;
  address?: string;
  contactEmail?: string;
  phone?: string;
  createdAt: any;
}

export interface AccountingDocument {
  id: string;
  clientId: string;
  type: 'invoice' | 'receipt' | 'bank_statement' | 'payroll_sheet';
  url: string;
  status: 'pending' | 'processed' | 'rejected';
  uploadedAt: any;
  uploadedBy: string;
  period: string;
}

export interface Transaction {
  id: string;
  clientId: string;
  date: any;
  description: string;
  amount: number;
  category: string;
  type: 'income' | 'expense';
  taxAmount?: number;
}

export interface Employee {
  id: string;
  clientId: string;
  name: string;
  position: string;
  salary: number;
  hireDate: string;
  status: 'active' | 'inactive';
}

export interface Payroll {
  id: string;
  employeeId: string;
  clientId: string;
  month: number;
  year: number;
  baseSalary: number;
  // Additions
  overtime?: number;
  bonus?: number;
  mealAllowance?: number;
  transportAllowance?: number;
  otherAdditions?: number;
  // Deductions
  socialSecurity: number; // INSS
  incomeTax: number; // IRT
  otherDeductions?: number;
  // Totals
  totalAdditions: number;
  totalDeductions: number;
  grossSalary: number;
  netSalary: number;
  status: 'draft' | 'paid';
  createdAt: any;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  price: number;
  instructor: string;
  thumbnailUrl?: string;
  category: string;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  status: 'active' | 'completed';
  enrolledAt: any;
}

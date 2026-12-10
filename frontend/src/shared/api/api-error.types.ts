export interface ApiFieldError {
  field?: string;
  code: string;
  message: string;
}

export interface ApiErrorStatus {
  success: false;
  code: string;
  message: string;
  errors?: ApiFieldError[];
}

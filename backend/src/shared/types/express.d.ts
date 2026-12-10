declare global {
  namespace Express {
    interface Locals {
      requestRef: string;
      legacyApiResponse?: boolean;
    }
  }
}

export {};

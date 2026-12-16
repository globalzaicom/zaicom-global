import { customAlphabet } from "nanoid";

const generateId = customAlphabet(
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  20,
);

export function generateReceiptNo(size:number): string {
  return `RCT-${generateId(size)}`;
}

export function generateTransactionId(size:number): string {
  return `TXN-${generateId(size)}`;
}
import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, adminAc } from "better-auth/plugins/admin/access";

// One entry per area of the app (mostly matching your Prisma tables).
// The list on the right = the actions that can be allowed or denied.
const statement = {
  ...defaultStatements, // keeps Better Auth's built-in "user" and "session" permissions

  // Catalog
  category: ["create", "update", "delete", "readAll", "read"],
  service: ["create", "update", "delete", "readAll", "read","activate","deActivate"],
  documentRequirement: ["create", "update", "delete", "readAll", "read"],
  // Prices are never edited: add a new one, deactivate the old one
  price: ["create", "deactivate", "readAll", "currentPrice", "read","activate"],

  // Orders
  // read    = only my own orders (customer) or orders assigned to me (merchant)
  // readAll = every order in the system
  order: ["create", "read", "readAll", "updateStatus", "cancel"],
  checkout: ["create", "read", "readAll"],

  // Files
  document: ["upload", "read", "delete", "readAll"],

  // Money
  payment: ["create", "read", "readAll", "refund"],

  // status
  status:["create","read"],

  // Page
  page: ["create", "read", "update"],
} as const;

export const ac = createAccessControl(statement);

// ADMIN: everything
export const admin = ac.newRole({
  ...adminAc.statements,
  category: ["create", "update", "delete", "readAll", "read"],
  service: ["create", "update", "delete", "readAll", "read","deActivate","activate"],
  documentRequirement: ["create", "update", "delete", "readAll", "read"],
  price: ["create", "deactivate", "readAll", "currentPrice", "read","activate"],
  order: ["create", "read", "readAll", "updateStatus", "cancel"],
  checkout: ["create", "read", "readAll"],
  document: ["upload", "read", "delete", "readAll"],
  payment: ["create", "read", "readAll", "refund"],
  page: ["create", "read", "update"],
  status:["read","create"]
});

// MERCHANT: does the work on orders assigned to them
export const merchant = ac.newRole({
  user: ["list"],
  category: ["readAll", "read"],
  service: ["readAll", "read"],
  documentRequirement: ["readAll", "read"],
  price: ["currentPrice"],
  order: ["read", "updateStatus","create"],
  checkout: ["read"], // needs the customer's details to do the work
  document: ["upload", "read"], // upload finished deliverables
  payment: ["read"],
  page: ["read"],
  status:["read","create"]
});

// USER (customer): buys services and tracks their own orders
export const user = ac.newRole({
  category: ["readAll", "read"],
  service: ["readAll", "read"],
  documentRequirement: ["readAll", "read"],
  price: ["currentPrice"],
  order: ["create", "read", "cancel"],
  checkout: ["create", "read"],
  document: ["upload", "read"], // upload ID proof, forms, etc.
  payment: ["create", "read"],
  page: ["read"],
  status:["read",]
});

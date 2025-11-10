import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  accounts: defineTable({
    userId: v.optional(v.id("users")),
    name: v.string(),
    accountNumber: v.number(),
    balance: v.number(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_account_number", ["accountNumber"])
    .index("by_user_and_account", ["userId", "accountNumber"])
    .index("by_name", ["name"]),

  transactions: defineTable({
    userId: v.optional(v.id("users")),
    accountId: v.id("accounts"),
    accountNumber: v.number(),
    type: v.union(v.literal("deposit"), v.literal("withdraw")),
    amount: v.number(),
    balanceAfter: v.number(),
    timestamp: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_account", ["accountId"])
    .index("by_user_and_account", ["userId", "accountId"])
    .index("by_account_number", ["accountNumber"])
    .index("by_timestamp", ["timestamp"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});

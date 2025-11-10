import { query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

// Helper function to check authentication
async function requireAuth(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new Error("Authentication required");
  }
  return userId;
}

// Get transaction history for a user's account
export const getTransactionHistory = query({
  args: {
    accountNumber: v.number(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await requireAuth(ctx);
    
    // First verify the account belongs to the user
    const account = await ctx.db
      .query("accounts")
      .withIndex("by_account_number", (q) => q.eq("accountNumber", args.accountNumber))
      .unique();

    if (!account || account.userId !== userId) {
      throw new Error("Account not found or access denied");
    }

    const transactions = await ctx.db
      .query("transactions")
      .withIndex("by_account", (q) => q.eq("accountId", account._id))
      .order("desc")
      .take(args.limit || 50);

    // Filter to only user's transactions
    return transactions.filter(t => t.userId === userId);
  },
});

// Get all transactions for the authenticated user
export const getAllTransactions = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await requireAuth(ctx);
    
    const transactions = await ctx.db
      .query("transactions")
      .order("desc")
      .take(args.limit || 100);

    // Filter to only user's transactions
    return transactions.filter(t => t.userId === userId);
  },
});

// Get account statistics for the authenticated user
export const getAccountStats = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireAuth(ctx);
    
    const accounts = await ctx.db
      .query("accounts")
      .collect();
      
    const transactions = await ctx.db
      .query("transactions")
      .collect();
    
    // Filter to only user's data
    const userAccounts = accounts.filter(account => account.userId === userId);
    const userTransactions = transactions.filter(t => t.userId === userId);
    
    const totalAccounts = userAccounts.length;
    const totalBalance = userAccounts.reduce((sum, account) => sum + account.balance, 0);
    const totalDeposits = userTransactions
      .filter(t => t.type === "deposit")
      .reduce((sum, t) => sum + t.amount, 0);
    const totalWithdrawals = userTransactions
      .filter(t => t.type === "withdraw")
      .reduce((sum, t) => sum + t.amount, 0);

    return {
      totalAccounts,
      totalBalance,
      totalDeposits,
      totalWithdrawals,
      totalTransactions: userTransactions.length,
    };
  },
});

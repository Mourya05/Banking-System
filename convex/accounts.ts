import { query, mutation } from "./_generated/server";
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

// Generate unique account number
async function generateAccountNumber(ctx: any): Promise<number> {
  const accounts = await ctx.db.query("accounts").collect();
  const maxAccountNumber = accounts.reduce((max: number, account: any) => 
    Math.max(max, account.accountNumber), 100000);
  return maxAccountNumber + 1;
}

// Create new account
export const createAccount = mutation({
  args: {
    name: v.string(),
    initialBalance: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await requireAuth(ctx);
    
    if (args.name.trim().length === 0) {
      throw new Error("Account name is required");
    }
    
    if (args.initialBalance < 1000) {
      throw new Error("Initial balance must be at least ₹1000");
    }

    const accountNumber = await generateAccountNumber(ctx);
    const now = Date.now();

    const accountId = await ctx.db.insert("accounts", {
      userId,
      name: args.name.trim(),
      accountNumber,
      balance: args.initialBalance,
      createdAt: now,
    });

    // Create initial transaction record
    await ctx.db.insert("transactions", {
      userId,
      accountId,
      accountNumber,
      type: "deposit",
      amount: args.initialBalance,
      balanceAfter: args.initialBalance,
      timestamp: now,
    });

    return { accountId, accountNumber };
  },
});

// Get all accounts for the authenticated user
export const getAllAccounts = query({
  args: {
    searchTerm: v.optional(v.string()),
    sortBy: v.optional(v.union(v.literal("name"), v.literal("accountNumber"), v.literal("balance"))),
    sortOrder: v.optional(v.union(v.literal("asc"), v.literal("desc"))),
  },
  handler: async (ctx, args) => {
    const userId = await requireAuth(ctx);
    
    let accounts = await ctx.db
      .query("accounts")
      .collect();

    // Filter to only user's accounts (handles both new accounts with userId and legacy accounts)
    accounts = accounts.filter(account => account.userId === userId);

    // Filter by search term
    if (args.searchTerm && args.searchTerm.trim()) {
      const searchLower = args.searchTerm.toLowerCase();
      accounts = accounts.filter(account => 
        account.name.toLowerCase().includes(searchLower) ||
        account.accountNumber.toString().includes(searchLower)
      );
    }

    // Sort accounts
    if (args.sortBy) {
      accounts.sort((a, b) => {
        let aVal = a[args.sortBy!];
        let bVal = b[args.sortBy!];
        
        if (typeof aVal === "string") {
          aVal = aVal.toLowerCase();
          bVal = (bVal as string).toLowerCase();
        }
        
        const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
        return args.sortOrder === "desc" ? -comparison : comparison;
      });
    }

    return accounts;
  },
});

// Get account by account number (only if owned by user)
export const getAccountByNumber = query({
  args: { accountNumber: v.number() },
  handler: async (ctx, args) => {
    const userId = await requireAuth(ctx);
    
    const account = await ctx.db
      .query("accounts")
      .withIndex("by_account_number", (q) => q.eq("accountNumber", args.accountNumber))
      .unique();
    
    if (!account || account.userId !== userId) {
      throw new Error("Account not found or access denied");
    }
    
    return account;
  },
});

// Deposit money (only to user's own account)
export const deposit = mutation({
  args: {
    accountNumber: v.number(),
    amount: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await requireAuth(ctx);
    
    if (args.amount <= 0) {
      throw new Error("Deposit amount must be positive");
    }

    const account = await ctx.db
      .query("accounts")
      .withIndex("by_account_number", (q) => q.eq("accountNumber", args.accountNumber))
      .unique();

    if (!account || account.userId !== userId) {
      throw new Error("Account not found or access denied");
    }

    const newBalance = account.balance + args.amount;

    // Update account balance
    await ctx.db.patch(account._id, { balance: newBalance });

    // Record transaction
    await ctx.db.insert("transactions", {
      userId,
      accountId: account._id,
      accountNumber: args.accountNumber,
      type: "deposit",
      amount: args.amount,
      balanceAfter: newBalance,
      timestamp: Date.now(),
    });

    return { newBalance };
  },
});

// Withdraw money (only from user's own account)
export const withdraw = mutation({
  args: {
    accountNumber: v.number(),
    amount: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await requireAuth(ctx);
    
    if (args.amount <= 0) {
      throw new Error("Withdrawal amount must be positive");
    }

    const account = await ctx.db
      .query("accounts")
      .withIndex("by_account_number", (q) => q.eq("accountNumber", args.accountNumber))
      .unique();

    if (!account || account.userId !== userId) {
      throw new Error("Account not found or access denied");
    }

    const newBalance = account.balance - args.amount;

    if (newBalance < 1000) {
      throw new Error("Insufficient balance. Minimum balance of ₹1000 must be maintained");
    }

    // Update account balance
    await ctx.db.patch(account._id, { balance: newBalance });

    // Record transaction
    await ctx.db.insert("transactions", {
      userId,
      accountId: account._id,
      accountNumber: args.accountNumber,
      type: "withdraw",
      amount: args.amount,
      balanceAfter: newBalance,
      timestamp: Date.now(),
    });

    return { newBalance };
  },
});

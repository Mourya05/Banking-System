import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function Transactions() {
  const [selectedAccount, setSelectedAccount] = useState("");
  const [transactionType, setTransactionType] = useState<"deposit" | "withdraw">("deposit");
  const [amount, setAmount] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const accounts = useQuery(api.accounts.getAllAccounts, {});
  const transactions = useQuery(
    api.transactions.getTransactionHistory,
    selectedAccount ? { accountNumber: parseInt(selectedAccount) } : "skip"
  );
  const user = useQuery(api.auth.loggedInUser);

  const deposit = useMutation(api.accounts.deposit);
  const withdraw = useMutation(api.accounts.withdraw);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString("en-IN");
  };

  const handleTransaction = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedAccount) {
      toast.error("Please select an account");
      return;
    }

    const transactionAmount = parseFloat(amount);
    if (isNaN(transactionAmount) || transactionAmount <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    setIsLoading(true);

    try {
      const accountNumber = parseInt(selectedAccount);
      
      if (transactionType === "deposit") {
        await deposit({ accountNumber, amount: transactionAmount });
        toast.success(`Successfully deposited ${formatCurrency(transactionAmount)}`);
      } else {
        await withdraw({ accountNumber, amount: transactionAmount });
        toast.success(`Successfully withdrew ${formatCurrency(transactionAmount)}`);
      }

      setAmount("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Transaction failed");
    } finally {
      setIsLoading(false);
    }
  };

  if (accounts === undefined) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const selectedAccountData = accounts.find(
    (acc) => acc.accountNumber.toString() === selectedAccount
  );

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-gray-900 mb-2">My Transactions</h2>
        <p className="text-gray-600">Deposit, withdraw, and view transaction history for {user?.email}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Transaction Form */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Make Transaction</h3>
          
          {accounts.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 text-lg">No accounts found</p>
              <p className="text-gray-400 text-sm mt-2">Create an account first to make transactions</p>
            </div>
          ) : (
            <form onSubmit={handleTransaction} className="space-y-6">
              <div>
                <label htmlFor="account" className="block text-sm font-medium text-gray-700 mb-2">
                  Select Your Account *
                </label>
                <select
                  id="account"
                  value={selectedAccount}
                  onChange={(e) => setSelectedAccount(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  required
                >
                  <option value="">Choose an account...</option>
                  {accounts.map((account) => (
                    <option key={account._id} value={account.accountNumber.toString()}>
                      {account.accountNumber} - {account.name} ({formatCurrency(account.balance)})
                    </option>
                  ))}
                </select>
              </div>

              {selectedAccountData && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-2">Account Details</h4>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p><span className="font-medium">Account Number:</span> {selectedAccountData.accountNumber}</p>
                    <p><span className="font-medium">Account Holder:</span> {selectedAccountData.name}</p>
                    <p><span className="font-medium">Current Balance:</span> {formatCurrency(selectedAccountData.balance)}</p>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Transaction Type *
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="deposit"
                      checked={transactionType === "deposit"}
                      onChange={(e) => setTransactionType(e.target.value as "deposit")}
                      className="mr-2"
                    />
                    <span className="text-green-600 font-medium">Deposit</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="withdraw"
                      checked={transactionType === "withdraw"}
                      onChange={(e) => setTransactionType(e.target.value as "withdraw")}
                      className="mr-2"
                    />
                    <span className="text-red-600 font-medium">Withdraw</span>
                  </label>
                </div>
              </div>

              <div>
                <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-2">
                  Amount (₹) *
                </label>
                <input
                  type="number"
                  id="amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  placeholder="Enter amount"
                  min="0.01"
                  step="0.01"
                  required
                />
                {transactionType === "withdraw" && selectedAccountData && (
                  <p className="text-sm text-gray-500 mt-1">
                    Maximum withdrawal: {formatCurrency(selectedAccountData.balance - 1000)}
                    (Minimum balance ₹1000 required)
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading || !selectedAccount}
                className={`w-full py-3 px-6 rounded-lg font-semibold transition-colors ${
                  transactionType === "deposit"
                    ? "bg-green-600 hover:bg-green-700 text-white"
                    : "bg-red-600 hover:bg-red-700 text-white"
                } focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isLoading
                  ? "Processing..."
                  : transactionType === "deposit"
                  ? "Deposit Money"
                  : "Withdraw Money"}
              </button>
            </form>
          )}
        </div>

        {/* Transaction History */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Transaction History</h3>
          </div>
          
          <div className="p-6">
            {!selectedAccount ? (
              <p className="text-gray-500 text-center py-8">
                Select an account to view transaction history
              </p>
            ) : transactions === undefined ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              </div>
            ) : transactions.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No transactions found</p>
            ) : (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {transactions.map((transaction) => (
                  <div
                    key={transaction._id}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          transaction.type === "deposit"
                            ? "bg-green-100 text-green-600"
                            : "bg-red-100 text-red-600"
                        }`}
                      >
                        {transaction.type === "deposit" ? "↗️" : "↙️"}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {transaction.type === "deposit" ? "Deposit" : "Withdrawal"}
                        </p>
                        <p className="text-sm text-gray-500">
                          {formatDate(transaction.timestamp)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`font-semibold ${
                          transaction.type === "deposit" ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {transaction.type === "deposit" ? "+" : "-"}
                        {formatCurrency(transaction.amount)}
                      </p>
                      <p className="text-sm text-gray-500">
                        Balance: {formatCurrency(transaction.balanceAfter)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

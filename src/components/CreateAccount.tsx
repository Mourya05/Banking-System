import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function CreateAccount() {
  const [name, setName] = useState("");
  const [initialBalance, setInitialBalance] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const createAccount = useMutation(api.accounts.createAccount);
  const user = useQuery(api.auth.loggedInUser);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      toast.error("Please enter account holder name");
      return;
    }
    
    const balance = parseFloat(initialBalance);
    if (isNaN(balance) || balance < 1000) {
      toast.error("Initial balance must be at least ₹1000");
      return;
    }

    setIsLoading(true);
    
    try {
      const result = await createAccount({
        name: name.trim(),
        initialBalance: balance,
      });
      
      toast.success(`Account created successfully! Account Number: ${result.accountNumber}`);
      setName("");
      setInitialBalance("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create account");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Create New Account</h2>
        <p className="text-gray-600">Add a new bank account for {user?.email}</p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
              Account Holder Name *
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              placeholder="Enter full name"
              required
            />
          </div>

          <div>
            <label htmlFor="balance" className="block text-sm font-medium text-gray-700 mb-2">
              Initial Balance (₹) *
            </label>
            <input
              type="number"
              id="balance"
              value={initialBalance}
              onChange={(e) => setInitialBalance(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              placeholder="Minimum ₹1000"
              min="1000"
              step="0.01"
              required
            />
            <p className="text-sm text-gray-500 mt-1">Minimum balance required: ₹1000</p>
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? "Creating Account..." : "Create Account"}
            </button>
            
            <button
              type="button"
              onClick={() => {
                setName("");
                setInitialBalance("");
              }}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
            >
              Clear
            </button>
          </div>
        </form>
      </div>

      {/* Info Card */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 max-w-2xl">
        <h3 className="text-lg font-semibold text-blue-900 mb-2">Account Creation Guidelines</h3>
        <ul className="text-blue-800 space-y-1 text-sm">
          <li>• Account numbers are automatically generated and unique</li>
          <li>• Minimum initial balance is ₹1000</li>
          <li>• Account holder name cannot be empty</li>
          <li>• All accounts are linked to your email: {user?.email}</li>
          <li>• All transactions are automatically logged</li>
        </ul>
      </div>
    </div>
  );
}

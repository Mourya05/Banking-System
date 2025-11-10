import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { SignOutButton } from "../SignOutButton";
import { Dashboard } from "./Dashboard";
import { CreateAccount } from "./CreateAccount";
import { ManageAccounts } from "./ManageAccounts";
import { Transactions } from "./Transactions";

type Page = "dashboard" | "create-account" | "manage-accounts" | "transactions";

export function BankingDashboard() {
  const [currentPage, setCurrentPage] = useState<Page>("dashboard");
  const user = useQuery(api.auth.loggedInUser);

  const navigation = [
    { id: "dashboard", name: "Dashboard", icon: "🏠" },
    { id: "create-account", name: "Create Account", icon: "➕" },
    { id: "manage-accounts", name: "Manage Accounts", icon: "👥" },
    { id: "transactions", name: "Transactions", icon: "💳" },
  ];

  const renderPage = () => {
    switch (currentPage) {
      case "dashboard":
        return <Dashboard />;
      case "create-account":
        return <CreateAccount />;
      case "manage-accounts":
        return <ManageAccounts />;
      case "transactions":
        return <Transactions />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <h1 className="text-2xl font-bold text-blue-600">Banking Management System</h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">Welcome, {user?.email}</span>
              <SignOutButton />
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          {/* Sidebar Navigation */}
          <nav className="w-64 bg-white rounded-lg shadow-sm p-6">
            <ul className="space-y-2">
              {navigation.map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => setCurrentPage(item.id as Page)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                      currentPage === item.id
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    <span className="text-lg">{item.icon}</span>
                    <span className="font-medium">{item.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {/* Main Content */}
          <main className="flex-1">
            {renderPage()}
          </main>
        </div>
      </div>
    </div>
  );
}

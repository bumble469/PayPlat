import { useState, useEffect } from "react";
import apiUri from "../api/api";
import apiRefresh from "../api/refresh";
import LogoutDialog from "../components/logoutDialog.jsx";
import DepositDialog from "../components/depositDialog.jsx";
import TransferDialog from "../components/transferDialog.jsx";
import { useAuth } from "../context/authContext.jsx";
import { v4 as uuidv4 } from "uuid";

const Dashboard = ({ setLoggedIn, showSnackbar }) => {
  const { user } = useAuth();

  const [openLogoutDialog, setOpenLogoutDialog] = useState(false);
  const [openDepositDialog, setOpenDepositDialog] = useState(false);
  const [openTransferDialog, setOpenTransferDialog] = useState(false);

  const [balance, setBalance] = useState(0);
  const [loadingAccount, setLoadingAccount] = useState(true);

  const [transactions, setTransactions] = useState([]);
  const [loadingTx, setLoadingTx] = useState(false);

  const userName = user?.name || "User";
  const accNo = user?.acc_no;

  useEffect(() => {
    fetchAccount();
    fetchMyTransactions();
  }, []);

  const fetchAccount = async () => {
    try {
      const res = await apiRefresh(() =>
        apiUri.get("/api/myaccount")
      );
      setBalance(res.data.account.balance);
    } catch {
      showSnackbar("Failed to load account", "error");
    } finally {
      setLoadingAccount(false);
    }
  };

  const fetchMyTransactions = async (limit = 20, offset = 0) => {
    setLoadingTx(true);
    try {
      const res = await apiRefresh(() =>
        apiUri.get("/api/mytransactions", {
          params: { limit, offset }
        })
      );
      setTransactions(res.data.transactions);
    } catch {
      showSnackbar("Failed to load transactions", "error");
    } finally {
      setLoadingTx(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiRefresh(() => apiUri.post("/api/auth/logout"));
      showSnackbar("Logged out successfully", "info");
    } catch {
      showSnackbar("Logout failed", "error");
    } finally {
      setLoggedIn(false);
    }
  };

  const handleDeposit = async (amount) => {
    const reference_id = uuidv4();

    try {
      await apiRefresh(() =>
        apiUri.post("/api/transaction/deposit", {
          amount,
          reference_id
        })
      );
      await fetchAccount();
      await fetchMyTransactions();
      showSnackbar("Deposit successful", "success");
      setOpenDepositDialog(false);
    } catch (err) {
      showSnackbar(
        err?.response?.data?.message || "Deposit failed",
        "error"
      );
    }
  };

  const handleTransfer = async ({ accountNo, amount }) => {
    const reference_id = uuidv4();

    try {
      await apiRefresh(() =>
        apiUri.post("/api/transaction/transfer", {
          to_acc_no: accountNo,
          amount,
          reference_id
        })
      );

      await fetchAccount();
      await fetchMyTransactions();

      showSnackbar("Transfer successful", "success");
      setOpenTransferDialog(false);
    } catch (err) {
      showSnackbar(
        err?.response?.data?.message || "Transfer failed",
        "error"
      );
    }
  };

  const formatDate = (value) => {
    return value.split(".")[0]
  };

  const copyAccNo = (accNo) => {
    navigator.clipboard.writeText(accNo)
    showSnackbar("Acc No copied to clipboard", "success")
  }

  return (
    <>
      <div className="min-h-screen bg-blue-50 px-4 py-6">
        <div className="max-w-6xl mx-auto mb-6 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-blue-700">PayPlat</h1>

          <div className="flex items-center gap-3">
            <div className="flex flex-col items-center sm:items-start">
              <span className="text-sm text-blue-600">
                Hi, {userName}
              </span>

              <span className="text-sm text-blue-600">
                Acc No:&nbsp;
                <button
                  onClick={() => copyAccNo(accNo)}
                  className="text-[12px] text-blue-700 hover:text-blue-900 opacity-70 hover:opacity-100"
                  title="Click to copy account number"
                >
                  {accNo}
                </button>
              </span>
            </div>

            <button
              onClick={() => setOpenDepositDialog(true)}
              className="px-3 py-2 text-sm bg-blue-600 text-white rounded-lg"
            >
              Deposit
            </button>

            <button
              onClick={() => setOpenTransferDialog(true)}
              className="px-3 py-2 text-sm border border-blue-300 text-blue-600 rounded-lg"
            >
              Transfer
            </button>

            <button
              onClick={() => setOpenLogoutDialog(true)}
              className="px-3 py-2 text-sm border border-blue-300 text-blue-600 rounded-lg"
            >
              Logout
            </button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Balance */}
          <div className="bg-white rounded-2xl border border-blue-100 p-6">
            <p className="text-sm text-blue-500 mb-1">Wallet Balance</p>
            <h2 className="text-3xl font-semibold text-blue-700 mb-6">
              {loadingAccount ? "Loading..." : `₹${balance.toLocaleString()}`}
            </h2>
          </div>

          {/* Transactions */}
          <div className="bg-white rounded-2xl border border-blue-100 p-6">
            <h3 className="text-sm font-semibold text-blue-600 mb-4">
              Recent Transactions
            </h3>

            <div className="space-y-3 max-h-[280px] overflow-y-auto">
              {loadingTx && (
                <p className="text-sm text-blue-400">Loading transactions...</p>
              )}

              {!loadingTx && transactions.length === 0 && (
                <p className="text-sm text-blue-400">No transactions yet</p>
              )}

              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex justify-between text-sm border-b pb-2"
                >
                  <div>
                    <p className="font-medium text-blue-700">
                      {tx.type === 1
                        ? "Deposit"
                        : tx.direction === "debit"
                          ? `Sent to ${tx.counterparty_name || "User"}`
                          : `Received from ${tx.counterparty_name || "User"}`}
                    </p>

                    <p className="text-xs text-blue-400">
                      {formatDate(tx.created_at)}
                    </p>
                  </div>

                  <p
                    className={`font-medium ${
                      tx.direction === "credit"
                        ? "text-green-600"
                        : "text-red-500"
                    }`}
                  >
                    {tx.direction === "credit" ? "+" : "-"}₹{tx.amount}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <LogoutDialog
        open={openLogoutDialog}
        onClose={() => setOpenLogoutDialog(false)}
        onConfirm={handleLogout}
      />

      <DepositDialog
        open={openDepositDialog}
        onClose={() => setOpenDepositDialog(false)}
        onConfirm={handleDeposit}
      />

      <TransferDialog
        open={openTransferDialog}
        onClose={() => setOpenTransferDialog(false)}
        onConfirm={handleTransfer}
      />
    </>
  );
};

export default Dashboard;

import { useEffect, useState } from "react";
import { authClient } from "./lib/auth-client";
import { getApiErrorMessage } from "./lib/api";
import {
  getTransactions,
  type TransactionSummary,
  type Transaction,
  type TransactionPagination,
} from "./services/transaction.service";
import { getWallets, type Wallet } from "./services/wallet.service";
import AuthPage from "./components/AuthPage";
import DashboardSidebar from "./components/DashboardSidebar";
import DashboardHeader from "./components/DashboardHeader";
import OverviewSection from "./components/OverviewSection";
import WalletSection from "./components/WalletSection";
import TransactionSection from "./components/TransactionSection";

const EMPTY_PAGINATION: TransactionPagination = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
};

const EMPTY_SUMMARY: TransactionSummary = {
  totalIncome: "0",
  totalExpense: "0",
  totalTransactions: 0,
};

export default function App() {
  const session = authClient.useSession();

  const [theme, setTheme] = useState<"light" | "dark">(() =>
    localStorage.getItem("pennyku-theme") === "dark" ? "dark" : "light",
  );
  const [activeNav, setActiveNav] = useState("Overview");
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [pagination, setPagination] =
    useState<TransactionPagination>(EMPTY_PAGINATION);
  const [summary, setSummary] = useState<TransactionSummary>(EMPTY_SUMMARY);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isDashboardDataLoading, setIsDashboardDataLoading] = useState(true);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);

  const currentUserId = session.data?.user?.id ?? null;
  const isCurrentUserDataReady =
    currentUserId !== null && loadedUserId === currentUserId;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("pennyku-theme", theme);
  }, [theme]);

  async function fetchDashboardData() {
    const [walletData, transactionData] = await Promise.all([
      getWallets(),
      getTransactions(1, 10),
    ]);

    return { walletData, transactionData };
  }

  async function loadDashboardData() {
    setIsDashboardDataLoading(true);
    setError("");

    try {
      const { walletData, transactionData } = await fetchDashboardData();

      setWallets(walletData);
      setTransactions(transactionData.data);
      setPagination(transactionData.pagination);
      setSummary(transactionData.summary);
      setLoadedUserId(currentUserId);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setIsDashboardDataLoading(false);
    }
  }

  async function handlePageChange(page: number) {
    try {
      const transactionData = await getTransactions(page, pagination.limit);

      setTransactions(transactionData.data);
      setPagination(transactionData.pagination);
      setSummary(transactionData.summary);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }

  async function handleTransactionSaved(
    _transaction: Transaction,
    options?: { preservePage?: boolean },
  ) {
    try {
      const targetPage = options?.preservePage ? pagination.page : 1;
      const [walletData, initialTransactionData] = await Promise.all([
        getWallets(),
        getTransactions(targetPage, pagination.limit),
      ]);

      let transactionData = initialTransactionData;

      if (
        transactionData.data.length === 0 &&
        targetPage > 1 &&
        transactionData.pagination.totalPages > 0
      ) {
        transactionData = await getTransactions(
          transactionData.pagination.totalPages,
          pagination.limit,
        );
      }

      setWallets(walletData);
      setTransactions(transactionData.data);
      setPagination(transactionData.pagination);
      setSummary(transactionData.summary);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }

  useEffect(() => {
    if (!currentUserId) return;

    let ignore = false;

    async function loadInitialDashboardData() {
      try {
        const { walletData, transactionData } = await fetchDashboardData();

        if (ignore) return;

        setWallets(walletData);
        setTransactions(transactionData.data);
        setPagination(transactionData.pagination);
        setSummary(transactionData.summary);
        setLoadedUserId(currentUserId);
      } catch (err) {
        if (!ignore) {
          setError(getApiErrorMessage(err));
          setLoadedUserId(currentUserId);
        }
      } finally {
        if (!ignore) {
          setIsDashboardDataLoading(false);
        }
      }
    }

    void loadInitialDashboardData();

    return () => {
      ignore = true;
    };
  }, [currentUserId]);

  function handleNavChange(newNav: string) {
    setActiveNav(newNav);
    setError("");
    setSuccess("");
  }

  if (session.isPending) {
    return (
      <main className="loading-screen">
        <div className="loading-mark">P</div>
        <p>Menyiapkan ruang finansialmu...</p>
      </main>
    );
  }

  if (!session.data?.user) {
    return <AuthPage />;
  }

  const user = {
    name: session.data.user.name,
    email: session.data.user.email,
  };

  const visibleWallets = isCurrentUserDataReady ? wallets : [];
  const visibleTransactions = isCurrentUserDataReady ? transactions : [];
  const visiblePagination = isCurrentUserDataReady
    ? pagination
    : EMPTY_PAGINATION;
  const visibleSummary = isCurrentUserDataReady ? summary : EMPTY_SUMMARY;
  const visibleLoading = !isCurrentUserDataReady || isDashboardDataLoading;

  return (
    <main className="dashboard">
      <DashboardSidebar
        user={user}
        activeNav={activeNav}
        onNavChange={handleNavChange}
        onLogout={() => {
          setWallets([]);
          setTransactions([]);
          setPagination(EMPTY_PAGINATION);
          setSummary(EMPTY_SUMMARY);
          setLoadedUserId(null);
          setIsDashboardDataLoading(true);
          setError("");
          setSuccess("");
          setActiveNav("Overview");
          void authClient.signOut();
        }}
      />

      <section className="dashboard-main">
        <DashboardHeader
          activeNav={activeNav}
          userName={user.name}
          theme={theme}
          onThemeToggle={() =>
            setTheme((current) => (current === "light" ? "dark" : "light"))
          }
        />

        {error && (
          <div className="form-message error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="form-message success" role="status">
            {success}
          </div>
        )}

        {activeNav === "Overview" && (
          <OverviewSection
            wallets={visibleWallets}
            transactions={visibleTransactions}
            summary={visibleSummary}
            loading={visibleLoading}
          />
        )}

        {activeNav === "Wallets" && (
          <WalletSection
            wallets={visibleWallets}
            onRefreshWallets={loadDashboardData}
            onError={setError}
            onSuccess={setSuccess}
          />
        )}

        {activeNav === "Transactions" && (
          <TransactionSection
            wallets={visibleWallets}
            transactions={visibleTransactions}
            pagination={visiblePagination}
            onPageChange={handlePageChange}
            onTransactionSaved={handleTransactionSaved}
            onError={setError}
            onSuccess={setSuccess}
          />
        )}

        <footer className="dashboard-footer">
          <span>PennyKu · Personal finance, made clearer.</span>
          <span>Take control, one step at a time.</span>
        </footer>
      </section>
    </main>
  );
}

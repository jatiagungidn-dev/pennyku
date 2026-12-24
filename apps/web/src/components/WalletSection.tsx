import { useState, type FormEvent } from "react";
import {
  createWallet,
  updateWallet,
  deleteWallet,
  type Wallet,
  type WalletType,
} from "../services/wallet.service";
import { formatIDR, formatNumberInput, parseNumberInput } from "../lib/format";
import { getApiErrorMessage } from "../lib/api";

type WalletSectionProps = {
  wallets: Wallet[];
  onRefreshWallets: () => Promise<void>;
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
};

const walletTypeLabel: Record<WalletType, string> = {
  cash: "Cash",
  bank: "Bank",
  "e-wallet": "E-Wallet",
  other: "Other",
};

export default function WalletSection({
  wallets,
  onRefreshWallets,
  onError,
  onSuccess,
}: WalletSectionProps) {
  const [saving, setSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [walletToEdit, setWalletToEdit] = useState<Wallet | null>(null);
  const [deletingWalletId, setDeletingWalletId] = useState<string | null>(null);
  const [walletToDelete, setWalletToDelete] = useState<Wallet | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [type, setType] = useState<WalletType>("cash");
  const [balance, setBalance] = useState("0");

  const [editName, setEditName] = useState("");
  const [editType, setEditType] = useState<WalletType>("cash");

  async function handleRefresh() {
    setIsRefreshing(true);
    try {
      await onRefreshWallets();
    } catch (err) {
      onError(getApiErrorMessage(err));
    } finally {
      setIsRefreshing(false);
    }
  }

  async function handleCreateWallet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    onError("");
    onSuccess("");

    const initialBalance = parseNumberInput(balance);

    if (
      !Number.isSafeInteger(initialBalance) ||
      initialBalance < 0 ||
      initialBalance > 99_999_999_999_999
    ) {
      onError(
        "Saldo awal harus berupa Rupiah antara 0 dan 99.999.999.999.999.",
      );
      setSaving(false);
      return;
    }

    try {
      await createWallet({
        name: name.trim(),
        type,
        initial_balance: initialBalance,
      });

      await onRefreshWallets();

      setName("");
      setType("cash");
      setBalance("0");
      setShowForm(false);
      onSuccess("Wallet berhasil dibuat!");
    } catch (err) {
      onError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateWallet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!walletToEdit) return;

    setSaving(true);
    onError("");
    onSuccess("");

    try {
      await updateWallet(walletToEdit.id, {
        name: editName.trim(),
        type: editType,
      });

      await onRefreshWallets();

      setWalletToEdit(null);
      setEditName("");
      setEditType("cash");

      onSuccess("Wallet berhasil diperbarui!");
    } catch (err) {
      onError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function handleEditClick(wallet: Wallet) {
    setWalletToEdit(wallet);
    setEditName(wallet.name);
    setEditType(wallet.type);

    setShowForm(false);
    onError("");
    onSuccess("");
  }

  async function handleDeleteWallet() {
    if (!walletToDelete) return;

    setDeletingWalletId(walletToDelete.id);
    onError("");
    onSuccess("");

    try {
      await deleteWallet(walletToDelete.id);

      await onRefreshWallets();

      onSuccess(`Wallet "${walletToDelete.name}" berhasil dihapus.`);
      setWalletToDelete(null);
    } catch (err) {
      onError(getApiErrorMessage(err));
    } finally {
      setDeletingWalletId(null);
    }
  }

  return (
    <section className="content-card wallet-section">
      <div className="section-heading">
        <div>
          <h2>My wallets</h2>
          <p>Semua tempat penyimpanan uangmu.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => {
            setShowForm((current) => {
              const next = !current;
              if (next) {
                setWalletToEdit(null);
              }
              return next;
            });
            onError("");
            onSuccess("");
          }}
        >
          {showForm ? "Cancel" : "+ Add wallet"}
        </button>
      </div>

      {showForm && (
        <form className="wallet-form" onSubmit={handleCreateWallet}>
          <div className="form-field">
            <label htmlFor="wallet-name">Wallet name</label>
            <input
              id="wallet-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Contoh: Dompet utama"
              maxLength={100}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="wallet-type">Wallet type</label>
            <select
              id="wallet-type"
              value={type}
              onChange={(event) => setType(event.target.value as WalletType)}
            >
              <option value="cash">Cash</option>
              <option value="bank">Bank</option>
              <option value="e-wallet">E-Wallet</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="wallet-balance">Initial balance (IDR)</label>
            <input
              id="wallet-balance"
              type="text"
              inputMode="numeric"
              value={formatNumberInput(balance)}
              onChange={(event) => {
                const digits = event.target.value.replace(/\D/g, "");
                setBalance(digits);
              }}
              placeholder="1.000.000"
              required
            />
          </div>

          <button className="submit-button" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Create wallet"}
          </button>
        </form>
      )}

      {walletToEdit && (
        <form className="wallet-form" onSubmit={handleUpdateWallet}>
          <h3>Edit wallet: {walletToEdit.name}</h3>

          <div className="form-field">
            <label htmlFor="edit-wallet-name">Wallet name</label>
            <input
              id="edit-wallet-name"
              value={editName}
              onChange={(event) => setEditName(event.target.value)}
              placeholder="Dompet utama"
              maxLength={100}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="edit-wallet-type">Wallet type</label>
            <select
              id="edit-wallet-type"
              value={editType}
              onChange={(event) =>
                setEditType(event.target.value as WalletType)
              }
            >
              <option value="cash">Cash</option>
              <option value="bank">Bank</option>
              <option value="e-wallet">E-Wallet</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="wallet-form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setWalletToEdit(null);
                setEditName("");
                setEditType("cash");
                onError("");
              }}
              disabled={saving}
            >
              Cancel
            </button>

            <button className="submit-button" type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      )}

      {wallets.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">▣</div>
          <h3>Wallet pertamamu dimulai di sini</h3>
          <p>Tambahkan Cash, Bank, atau E-Wallet untuk mulai mengatur saldo.</p>

          {!showForm && (
            <button
              className="primary-button"
              onClick={() => setShowForm(true)}
            >
              Create your first wallet ↗
            </button>
          )}
        </div>
      ) : (
        <div className="wallet-list">
          {wallets.map((wallet) => (
            <article className="wallet-item" key={wallet.id}>
              <div className="wallet-item-icon">▣</div>

              <div className="wallet-item-details">
                <strong>{wallet.name}</strong>
                <span>{walletTypeLabel[wallet.type]}</span>
              </div>

              <div className="wallet-item-actions">
                <strong className="wallet-item-balance">
                  {formatIDR(Number(wallet.current_balance))}
                </strong>

                <div className="wallet-action-buttons">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => handleEditClick(wallet)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className="danger-button"
                    onClick={() => setWalletToDelete(wallet)}
                    disabled={deletingWalletId === wallet.id}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <button
        className="text-button"
        onClick={() => void handleRefresh()}
        disabled={isRefreshing}
      >
        {isRefreshing ? "Refreshing..." : "Refresh wallets"}
      </button>

      {walletToDelete && (
        <div
          className="modal-overlay"
          role="presentation"
          onClick={() => {
            if (!deletingWalletId) {
              setWalletToDelete(null);
            }
          }}
        >
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-wallet-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-icon">🗑</div>

            <h3 id="delete-wallet-title">
              Hapus wallet “{walletToDelete.name}”?
            </h3>

            <p>
              Wallet hanya dapat dihapus jika belum memiliki transaksi. Setelah
              dihapus, saldo wallet tidak akan lagi masuk ke total balance.
            </p>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setWalletToDelete(null)}
                disabled={deletingWalletId === walletToDelete.id}
              >
                Keep wallet
              </button>

              <button
                type="button"
                className="danger-button solid"
                onClick={() => void handleDeleteWallet()}
                disabled={deletingWalletId === walletToDelete.id}
              >
                {deletingWalletId === walletToDelete.id
                  ? "Deleting..."
                  : "Delete permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

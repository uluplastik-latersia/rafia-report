"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw, Database } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  const isBlockedDb =
    error.message?.includes("BLOCKED") ||
    error.message?.includes("plan") ||
    error.message?.includes("forbidden") ||
    error.digest === "189045403";

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="bg-surface border border-border w-full max-w-md rounded-2xl p-6 shadow-xl text-center space-y-4 animate-in fade-in zoom-in duration-200">
        <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
          {isBlockedDb ? (
            <Database className="w-8 h-8 text-red-600" />
          ) : (
            <AlertTriangle className="w-8 h-8 text-red-600" />
          )}
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-bold text-foreground">
            {isBlockedDb
              ? "Layanan Database Terkendala"
              : "Terjadi Kendala pada Sistem"}
          </h2>
          <p className="text-xs text-foreground-muted leading-relaxed">
            {isBlockedDb
              ? "Koneksi ke database Turso saat ini terhenti karena mencapai batas kuota pemakaian (Plan Limit) atau kendala akun cloud."
              : "Halaman tidak dapat dimuat karena terjadi kesalahan server saat mengambil data."}
          </p>
        </div>

        {isBlockedDb && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-left text-xs text-amber-900 space-y-1.5 leading-relaxed">
            <p className="font-bold flex items-center gap-1.5 text-amber-800">
              💡 Solusi Cepat untuk Admin:
            </p>
            <ol className="list-decimal list-inside space-y-1 text-[11px] text-amber-950">
              <li>
                Buka dashboard Turso di{" "}
                <span className="font-mono font-bold">turso.tech/app</span>.
              </li>
              <li>Masuk ke organisasi <strong>uluplastik-latersia</strong>.</li>
              <li>
                Cek status database atau menu <strong>Billing / Plan</strong> untuk
                membuka blokir kuota bulanan.
              </li>
            </ol>
          </div>
        )}

        {error.digest && (
          <p className="text-[10px] text-foreground-muted font-mono">
            Kode Error Digest: {error.digest}
          </p>
        )}

        <div className="pt-2 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full py-3 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all shadow-md cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Coba Muat Ulang
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full py-2.5 bg-background hover:bg-surface border border-border text-foreground font-semibold rounded-xl text-xs active:scale-95 transition-all cursor-pointer"
          >
            Segarkan Halaman Penuh
          </button>
        </div>
      </div>
    </div>
  );
}

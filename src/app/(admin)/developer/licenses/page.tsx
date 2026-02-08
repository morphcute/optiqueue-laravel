// src/app/(admin)/developer/licenses/page.tsx
"use client";

import { useState, useEffect } from "react";
import { Copy, Plus, RefreshCw, Trash2, CheckCircle, XCircle } from "lucide-react";
import toast from "react-hot-toast";

type IssuedLicense = {
  id: number;
  key: string;
  clientEmail: string | null;
  planType: string;
  daysValid: number;
  isRedeemed: boolean;
  redeemedBy: string | null;
  redeemedAt: string | null;
  createdAt: string;
};

export default function LicenseManager() {
  const [licenses, setLicenses] = useState<IssuedLicense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  
  // Form
  const [planType, setPlanType] = useState("MONTHLY");
  const [daysValid, setDaysValid] = useState(30);
  const [email, setEmail] = useState("");

  const fetchLicenses = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/developer/licenses");
      if (res.status === 403) {
        toast.error("Access Denied: You are not the License Server.");
        return;
      }
      const data = await res.json();
      if (data.status === "success") {
        setLicenses(data.licenses);
      }
    } catch (err) {
      toast.error("Failed to load licenses");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLicenses();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/developer/licenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planType, daysValid, email }),
      });
      const data = await res.json();
      if (data.status === "success") {
        toast.success("License Generated!");
        setShowModal(false);
        fetchLicenses();
      } else {
        toast.error("Failed to generate");
      }
    } catch (err) {
      toast.error("Error creating license");
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Key copied!");
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-800 dark:text-white tracking-tight">
            Distributor Dashboard
          </h1>
          <p className="text-slate-500 mt-1">
            Manage keys you sell to clients. This is your "Remote License Server" interface.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-blue-500/20 transition-all"
        >
          <Plus className="w-5 h-5" />
          Generate New Key
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <RefreshCw className="w-8 h-8 animate-spin text-slate-400" />
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-4 font-bold text-slate-500 text-sm uppercase">License Key</th>
                <th className="p-4 font-bold text-slate-500 text-sm uppercase">Plan</th>
                <th className="p-4 font-bold text-slate-500 text-sm uppercase">Status</th>
                <th className="p-4 font-bold text-slate-500 text-sm uppercase">Assigned To</th>
                <th className="p-4 font-bold text-slate-500 text-sm uppercase">Redeemed By</th>
                <th className="p-4 font-bold text-slate-500 text-sm uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {licenses.map((lic) => (
                <tr key={lic.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="p-4 font-mono text-sm font-bold text-slate-700 dark:text-slate-300">
                    {lic.key}
                  </td>
                  <td className="p-4">
                    <span className={`
                      px-2 py-1 rounded-lg text-xs font-bold uppercase tracking-wide
                      ${lic.planType === 'TRIAL' ? 'bg-orange-100 text-orange-600' : ''}
                      ${lic.planType === 'MONTHLY' ? 'bg-blue-100 text-blue-600' : ''}
                      ${lic.planType === 'YEARLY' ? 'bg-purple-100 text-purple-600' : ''}
                      ${lic.planType === 'LIFETIME' ? 'bg-emerald-100 text-emerald-600' : ''}
                    `}>
                      {lic.planType} ({lic.daysValid}d)
                    </span>
                  </td>
                  <td className="p-4">
                    {lic.isRedeemed ? (
                      <span className="flex items-center gap-1 text-emerald-500 text-sm font-bold">
                        <CheckCircle className="w-4 h-4" /> Active
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-slate-400 text-sm font-bold">
                        <XCircle className="w-4 h-4" /> Unused
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-sm text-slate-600 dark:text-slate-400">
                    {lic.clientEmail || "Any"}
                  </td>
                  <td className="p-4 text-sm text-slate-600 dark:text-slate-400">
                    {lic.redeemedBy || "-"}
                  </td>
                  <td className="p-4">
                    <button
                      onClick={() => copyToClipboard(lic.key)}
                      className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 hover:text-blue-500 transition-colors"
                      title="Copy Key"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {licenses.length === 0 && (
            <div className="p-12 text-center text-slate-400">
              No licenses generated yet. Create one to get started.
            </div>
          )}
        </div>
      )}

      {/* CREATE MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl shadow-2xl p-6 border border-slate-200 dark:border-slate-800">
            <h2 className="text-xl font-bold mb-4 text-slate-800 dark:text-white">Generate License</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-500 mb-1">Plan Type</label>
                <select
                  value={planType}
                  onChange={(e) => setPlanType(e.target.value)}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="TRIAL">Trial</option>
                  <option value="MONTHLY">Monthly Subscription</option>
                  <option value="YEARLY">Yearly Subscription</option>
                  <option value="LIFETIME">Lifetime / Developer</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-500 mb-1">Validity (Days)</label>
                <input
                  type="number"
                  value={daysValid}
                  onChange={(e) => setDaysValid(parseInt(e.target.value))}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-500 mb-1">Client Email (Optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="limit-to-this-email@client.com"
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-slate-400 mt-1">Leave empty to allow any email to redeem this key.</p>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-500/20 transition-all"
                >
                  Generate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

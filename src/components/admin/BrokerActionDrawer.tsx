// src/components/admin/BrokerActionDrawer.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateHireRequest } from "@/app/admin/actions";
import type { HireStatus } from "@/types/database";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

interface Props {
  request: {
    id: string;
    status: HireStatus;
    assigned_supplier_name: string | null;
    supplier_cost: number | null;
    quoted_price_to_customer: number | null;
    site_contact_name: string;
  };
  suppliers?: Array<{
    id: string;
    company_name: string;
    contact_phone: string;
  }>;
}

export default function BrokerActionDrawer({ request, suppliers = [] }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [status, setStatus] = useState<HireStatus>(request.status);
  const [supplierName, setSupplierName] = useState(
    request.assigned_supplier_name || ""
  );
  const [supplierCost, setSupplierCost] = useState(
    request.supplier_cost ? String(request.supplier_cost) : ""
  );
  const [quotePrice, setQuotePrice] = useState(
    request.quoted_price_to_customer
      ? String(request.quoted_price_to_customer)
      : ""
  );

  const cost = Number(supplierCost) || 0;
  const quote = Number(quotePrice) || 0;
  const margin = quote - cost;

  function handleOpenChange(next: boolean) {
    if (loading) return;
    setOpen(next);
    if (!next) setError(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const result = await updateHireRequest(request.id, {
        status,
        assigned_supplier_name: supplierName.trim() || null,
        supplier_cost: cost > 0 ? cost : null,
        quoted_price_to_customer: quote > 0 ? quote : null,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("The dispatch update could not be saved. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger className="inline-flex items-center justify-center rounded-lg h-10 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-mono text-xs font-bold uppercase tracking-wider px-5 transition-colors cursor-pointer shadow-md">
        Manage Dispatch
      </DialogTrigger>

      <DialogContent className="sm:max-w-md bg-zinc-950 border-white/[0.08] text-zinc-100">
        <DialogHeader>
          <DialogTitle className="font-mono text-lg font-bold text-white uppercase">
            Broker Operations Desk
          </DialogTitle>
          <DialogDescription className="font-mono text-xs text-zinc-400">
            Client: {request.site_contact_name} · Confidential Broker Fields
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4 mt-3">
          {/* Status Select */}
          <div>
            <Label className="text-xs font-mono uppercase text-zinc-400">
              Pipeline Status
            </Label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as HireStatus)}
              className="mt-1.5 w-full h-11 bg-zinc-900 border border-zinc-700 rounded-md font-mono text-xs text-zinc-100 px-3 focus:outline-none focus:border-amber-400"
            >
              <option value="pending">PENDING (Reviewing)</option>
              <option value="sourcing">SOURCING (Calling Yards)</option>
              <option value="quoted">QUOTED (Price Sent)</option>
              <option value="confirmed">CONFIRMED (Contract Signed)</option>
              <option value="active">ACTIVE (Machine on Site)</option>
              <option value="off_hired">OFF-HIRED (Completed)</option>
              <option value="cancelled">CANCELLED</option>
            </select>
          </div>

          {/* Quick Assign from Relevant Plant Yards */}
          {suppliers.length > 0 && (
            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Candidate Partner Yards With This Equipment
              </Label>
              <select
                onChange={(e) => {
                  if (e.target.value) setSupplierName(e.target.value);
                }}
                className="mt-1.5 w-full h-10 bg-zinc-900 border border-zinc-700 rounded-md font-mono text-xs text-zinc-300 px-3 focus:outline-none focus:border-amber-400"
              >
                <option value="">-- Quick select a yard with stock --</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.company_name}>
                    {s.company_name} ({s.contact_phone})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Assigned Supplier Name */}
          <div>
            <Label className="text-xs font-mono uppercase text-zinc-400">
              Assigned Supplier (Confidential)
            </Label>
            <Input
              placeholder="e.g. Cape Civils Plant Yard"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              className="mt-1.5 h-11 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-sm"
            />
          </div>

          {/* Financials: Cost vs Quote */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Supplier Cost (ZAR)
              </Label>
              <Input
                type="number"
                placeholder="2500"
                value={supplierCost}
                onChange={(e) => setSupplierCost(e.target.value)}
                className="mt-1.5 h-11 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-sm"
              />
            </div>

            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Customer Quote (ZAR)
              </Label>
              <Input
                type="number"
                placeholder="3500"
                value={quotePrice}
                onChange={(e) => setQuotePrice(e.target.value)}
                className="mt-1.5 h-11 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-sm"
              />
            </div>
          </div>

          {/* Live Profit Preview */}
          <div className="rounded border border-white/10 bg-zinc-900/60 p-3 font-mono flex items-center justify-between text-xs">
            <span className="text-zinc-400">Projected Broker Margin:</span>
            <span
              className={`font-bold text-sm ${
                margin > 0 ? "text-emerald-400" : "text-zinc-400"
              }`}
            >
              R {margin.toLocaleString()}
            </span>
          </div>

          {error && (
            <p role="alert" className="rounded border border-red-900 bg-red-950/50 p-3 font-mono text-xs text-red-300">
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-mono font-bold uppercase tracking-wider text-xs"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Save & Update Pipeline"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
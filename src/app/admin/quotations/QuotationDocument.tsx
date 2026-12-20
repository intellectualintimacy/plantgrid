import Image from "next/image";

type QuotationItem = {
  id: string;
  item_type: "equipment" | "transport" | "other";
  description: string;
  quantity: number;
  hire_type: "dry" | "wet" | null;
  rate_basis: "daily" | "weekly" | "fixed" | null;
  customer_rate: number;
  billable_periods: number;
  line_total: number;
};

export type QuotationDocumentData = {
  id: string;
  quote_number: string;
  revision: number;
  status: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  site_address: string | null;
  site_postcode: string | null;
  hire_type: string;
  start_date: string;
  end_date: string;
  subtotal_excl_vat: number;
  logistics_total: number;
  vat_amount: number;
  total_incl_vat: number;
  validity_date: string;
  created_at: string;
  signatory_name: string | null;
  signatory_designation: string | null;
  signature_url: string | null;
  quotation_items: QuotationItem[];
};

const money = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatDate(value: string | null | undefined) {
  if (!value) return "—";

  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString(
    "en-ZA",
    {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }
  );
}

function getItemTypeLabel(item: QuotationItem) {
  if (item.item_type === "equipment") {
    const arrangement = item.hire_type
      ? `${item.hire_type.toUpperCase()} HIRE`
      : "EQUIPMENT HIRE";

    return arrangement;
  }

  if (item.item_type === "transport") return "TRANSPORT / LOGISTICS";

  return "OTHER CHARGE";
}

function getRateDescription(item: QuotationItem) {
  if (item.item_type !== "equipment") {
    return "Once-off charge";
  }

  if (item.rate_basis === "fixed") {
    return "Fixed hire price";
  }

  if (item.rate_basis === "weekly") {
    return `Weekly rate × ${item.billable_periods} ${
      item.billable_periods === 1 ? "week" : "weeks"
    }`;
  }

  return `Daily rate × ${item.billable_periods} ${
    item.billable_periods === 1 ? "day" : "days"
  }`;
}

export default function QuotationDocument({
  quotation,
}: {
  quotation: QuotationDocumentData;
}) {
  const items = quotation.quotation_items ?? [];

  return (
    <article className="quotation-document mx-auto w-full max-w-[850px] bg-white text-zinc-900 shadow-xl">
      <div className="border-b-[5px] border-amber-400 px-8 py-8 sm:px-12">
        <div className="flex flex-col justify-between gap-6 sm:flex-row">
          <div>
            <img
            src="/PlantGrid_Logo.png"
            alt="PlantGrid South Africa"
            className="h-14 w-auto object-contain object-left"
            />
            <div className="mt-4 space-y-1 text-xs text-zinc-600">
              <p>PlantGrid (Pty) Ltd</p>
              <p>www.plantgrid.co.za</p>
              <p>info@plantgrid.co.za</p>
              <p>+27 69 834 3972</p>
            </div>
          </div>

          <div className="sm:text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">
              Customer quotation
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950">
              {quotation.quote_number}
            </h1>
            <p className="mt-1 text-xs text-zinc-500">
              Revision {quotation.revision}
            </p>

            {quotation.status === "draft" && (
              <span className="mt-3 inline-flex border border-amber-500 bg-amber-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                Draft - not issued
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-8 px-8 py-8 sm:px-12">
        <section className="grid gap-7 sm:grid-cols-2">
          <div>
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">
              Prepared for
            </p>
            <p className="text-sm font-bold text-zinc-950">
              {quotation.customer_name}
            </p>
            <p className="mt-1 text-xs text-zinc-600">
              {quotation.customer_email}
            </p>
            {quotation.customer_phone && (
              <p className="mt-1 text-xs text-zinc-600">
                {quotation.customer_phone}
              </p>
            )}
          </div>

          <div>
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">
              Project site
            </p>
            <p className="whitespace-pre-line text-xs leading-5 text-zinc-700">
              {quotation.site_address || "Not specified"}
              {quotation.site_postcode
                ? `\n${quotation.site_postcode}`
                : ""}
            </p>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-5 border-y border-zinc-200 py-5 sm:grid-cols-4">
          <DocumentDetail
            label="Quotation date"
            value={formatDate(quotation.created_at)}
          />
          <DocumentDetail
            label="Valid until"
            value={formatDate(quotation.validity_date)}
          />
          <DocumentDetail
            label="Hire starts"
            value={formatDate(quotation.start_date)}
          />
          <DocumentDetail
            label="Hire ends"
            value={formatDate(quotation.end_date)}
          />
        </section>

        <section>
          <div className="mb-3">
            <h2 className="text-sm font-bold text-zinc-950">
              Quotation breakdown
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Pricing is shown in South African rand (ZAR).
            </p>
          </div>

          <div className="overflow-hidden border border-zinc-200">
            <table className="w-full table-fixed text-left">
              <thead className="bg-zinc-100">
                <tr className="text-[9px] font-bold uppercase tracking-wider text-zinc-600">
                  <th className="w-[43%] px-3 py-3">Description</th>
                  <th className="w-[13%] px-2 py-3 text-center">Qty</th>
                  <th className="w-[20%] px-2 py-3 text-right">Rate</th>
                  <th className="w-[24%] px-3 py-3 text-right">Amount</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-zinc-200">
                {items.map((item) => (
                  <tr key={item.id} className="align-top">
                    <td className="px-3 py-3">
                      <p className="break-words text-xs font-semibold text-zinc-900">
                        {item.description}
                      </p>
                      <p className="mt-1 text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                        {getItemTypeLabel(item)}
                      </p>
                      <p className="mt-1 text-[10px] text-zinc-500">
                        {getRateDescription(item)}
                      </p>
                    </td>

                    <td className="px-2 py-3 text-center text-xs text-zinc-700">
                      {item.quantity}
                    </td>

                    <td className="px-2 py-3 text-right text-xs tabular-nums text-zinc-700">
                      {money.format(Number(item.customer_rate || 0))}
                    </td>

                    <td className="px-3 py-3 text-right text-xs font-semibold tabular-nums text-zinc-950">
                      {money.format(Number(item.line_total || 0))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="flex justify-end">
          <div className="w-full max-w-sm space-y-3">
            <div className="flex justify-between gap-4 text-xs text-zinc-600">
              <span>Subtotal excluding VAT</span>
              <span className="tabular-nums">
                {money.format(Number(quotation.subtotal_excl_vat || 0))}
              </span>
            </div>

            <div className="flex justify-between gap-4 text-xs text-zinc-600">
              <span>VAT</span>
              <span className="tabular-nums">
                {money.format(Number(quotation.vat_amount || 0))}
              </span>
            </div>

            <div className="flex justify-between gap-4 border-t-2 border-zinc-900 pt-3">
              <span className="text-sm font-bold text-zinc-950">
                Total payable
              </span>
              <span className="text-lg font-black tabular-nums text-zinc-950">
                {money.format(Number(quotation.total_incl_vat || 0))}
              </span>
            </div>
          </div>
        </section>

        <section className="space-y-2 border-t border-zinc-200 pt-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-800">
            Quotation notes
          </h2>
          <ul className="list-disc space-y-1 pl-4 text-[10px] leading-4 text-zinc-600">
            <li>
              This quotation is valid until{" "}
              {formatDate(quotation.validity_date)}.
            </li>
            <li>
              Equipment availability remains subject to supplier confirmation.
            </li>
            <li>
              The hire arrangement is{" "}
              {quotation.hire_type?.toUpperCase() || "AS QUOTED"}.
            </li>
            <li>
              Any additional work, time, transport or charges not included in
              this quotation must be agreed separately.
            </li>
          </ul>
        </section>

        <section className="grid gap-8 border-t border-zinc-200 pt-6 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Prepared and authorised by
            </p>

            {quotation.signature_url ? (
              <div className="mt-3 flex h-20 items-center">
                <Image
                  src={quotation.signature_url}
                  width={300}
                  height={80}
                  alt="Authorised signatory signature"
                  unoptimized
                  className="max-h-20 w-auto max-w-[240px] object-contain"
                />
              </div>
            ) : (
              <div className="mt-3 h-20 border-b border-zinc-300" />
            )}

            <p className="mt-2 text-xs font-bold text-zinc-900">
              {quotation.signatory_name || "Authorised representative"}
            </p>
            <p className="mt-1 text-[10px] text-zinc-500">
              {quotation.signatory_designation || "PlantGrid South Africa"}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Customer acceptance
            </p>
            <div className="mt-10 border-b border-zinc-300" />
            <p className="mt-2 text-[10px] text-zinc-500">
              Name and signature
            </p>
            <div className="mt-5 border-b border-zinc-300" />
            <p className="mt-2 text-[10px] text-zinc-500">
              Date
            </p>
          </div>
        </section>
      </div>

      <footer className="border-t border-zinc-200 bg-zinc-50 px-8 py-4 text-center sm:px-12">
        <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
          PlantGrid South Africa · plantgrid.co.za · info@plantgrid.co.za
        </p>
      </footer>
    </article>
  );
}

function DocumentDetail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">
        {label}
      </p>
      <p className="mt-1 text-xs font-semibold text-zinc-900">{value}</p>
    </div>
  );
}
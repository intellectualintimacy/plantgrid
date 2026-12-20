import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";

import type { QuotationDocumentData } from "./QuotationDocument";

type QuotationPdfProps = {
  quotation: QuotationDocumentData;
  logoDataUrl: string | null;
  signatureDataUrl: string | null;
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 34,
    paddingBottom: 48,
    paddingHorizontal: 42,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#18181b",
    backgroundColor: "#ffffff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 4,
    borderBottomColor: "#fbbf24",
    paddingBottom: 18,
    marginBottom: 24,
  },
  logoColumn: {
    width: "55%",
  },
  logo: {
    width: 155,
    height: 52,
    objectFit: "contain",
    objectPosition: "left",
    marginBottom: 8,
  },
  companyDetails: {
    fontSize: 8,
    lineHeight: 1.55,
    color: "#52525b",
  },
  quoteColumn: {
    width: "42%",
    alignItems: "flex-end",
    paddingTop: 3,
  },
  eyebrow: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 1.4,
    color: "#71717a",
    textTransform: "uppercase",
  },
  quoteNumber: {
    marginTop: 7,
    fontSize: 17,
    fontFamily: "Helvetica-Bold",
    color: "#09090b",
  },
  revision: {
    marginTop: 4,
    fontSize: 8,
    color: "#71717a",
  },
  draft: {
    marginTop: 9,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: "#d97706",
    backgroundColor: "#fffbeb",
    color: "#92400e",
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 0.7,
  },
  section: {
    marginBottom: 19,
  },
  twoColumns: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  halfColumn: {
    width: "47%",
  },
  sectionLabel: {
    marginBottom: 7,
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 1.1,
    color: "#71717a",
    textTransform: "uppercase",
  },
  customerName: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    marginBottom: 4,
  },
  secondaryText: {
    fontSize: 8,
    lineHeight: 1.5,
    color: "#52525b",
  },
  detailsGrid: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#e4e4e7",
    paddingVertical: 12,
    marginBottom: 20,
  },
  detail: {
    width: "25%",
    paddingRight: 5,
  },
  detailLabel: {
    fontSize: 6.5,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 0.7,
    color: "#71717a",
    textTransform: "uppercase",
  },
  detailValue: {
    marginTop: 5,
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#18181b",
  },
  heading: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    marginBottom: 4,
  },
  subheading: {
    fontSize: 8,
    color: "#71717a",
    marginBottom: 10,
  },
  table: {
    borderWidth: 1,
    borderColor: "#e4e4e7",
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#f4f4f5",
    paddingVertical: 9,
    paddingHorizontal: 7,
  },
  tableHeaderText: {
    fontSize: 6.5,
    fontFamily: "Helvetica-Bold",
    color: "#52525b",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 10,
    paddingHorizontal: 7,
    borderTopWidth: 1,
    borderTopColor: "#e4e4e7",
    minHeight: 38,
  },
  descriptionColumn: {
    width: "43%",
    paddingRight: 5,
  },
  quantityColumn: {
    width: "12%",
    textAlign: "center",
  },
  rateColumn: {
    width: "21%",
    textAlign: "right",
    paddingRight: 4,
  },
  amountColumn: {
    width: "24%",
    textAlign: "right",
  },
  itemDescription: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    lineHeight: 1.35,
  },
  itemMeta: {
    marginTop: 3,
    fontSize: 6.5,
    color: "#71717a",
    lineHeight: 1.4,
  },
  cellText: {
    fontSize: 7.5,
    color: "#3f3f46",
  },
  amountText: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: "#18181b",
  },
  totalsContainer: {
    width: "52%",
    alignSelf: "flex-end",
    marginTop: 16,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  totalLabel: {
    fontSize: 8,
    color: "#52525b",
  },
  totalValue: {
    fontSize: 8,
    color: "#3f3f46",
  },
  grandTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 2,
    borderTopColor: "#18181b",
    paddingTop: 10,
    marginTop: 3,
  },
  grandTotalLabel: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
  },
  grandTotalValue: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
  },
  notes: {
    borderTopWidth: 1,
    borderTopColor: "#e4e4e7",
    paddingTop: 13,
    marginTop: 22,
  },
  note: {
    fontSize: 7.5,
    lineHeight: 1.55,
    color: "#52525b",
    marginBottom: 3,
  },
  signatures: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#e4e4e7",
    paddingTop: 15,
    marginTop: 19,
  },
  signatureColumn: {
    width: "46%",
  },
  signatureImageWrap: {
    height: 54,
    justifyContent: "center",
    alignItems: "flex-start",
    marginTop: 5,
  },
  signatureImage: {
    maxWidth: 180,
    maxHeight: 50,
    objectFit: "contain",
  },
  signatureLine: {
    height: 43,
    borderBottomWidth: 1,
    borderBottomColor: "#a1a1aa",
    marginTop: 5,
  },
  signatoryName: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    marginTop: 5,
  },
  signatoryRole: {
    fontSize: 7,
    color: "#71717a",
    marginTop: 3,
  },
  footer: {
    position: "absolute",
    bottom: 19,
    left: 42,
    right: 42,
    borderTopWidth: 1,
    borderTopColor: "#e4e4e7",
    paddingTop: 8,
    textAlign: "center",
    fontSize: 6.5,
    color: "#71717a",
    letterSpacing: 0.5,
  },
});

const money = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatDate(value: string | null | undefined) {
  if (!value) return "—";

  const datePart = value.slice(0, 10);
  const date = new Date(`${datePart}T12:00:00`);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-ZA", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Johannesburg",
  });
}

function itemTypeLabel(
  item: QuotationDocumentData["quotation_items"][number]
) {
  if (item.item_type === "equipment") {
    return item.hire_type
      ? `${item.hire_type.toUpperCase()} HIRE`
      : "EQUIPMENT HIRE";
  }

  if (item.item_type === "transport") return "TRANSPORT / LOGISTICS";

  return "OTHER CHARGE";
}

function rateDescription(
  item: QuotationDocumentData["quotation_items"][number]
) {
  if (item.item_type !== "equipment") return "Once-off charge";

  if (item.rate_basis === "fixed") return "Fixed hire price";

  if (item.rate_basis === "weekly") {
    return `Weekly rate × ${item.billable_periods} ${
      item.billable_periods === 1 ? "week" : "weeks"
    }`;
  }

  return `Daily rate × ${item.billable_periods} ${
    item.billable_periods === 1 ? "day" : "days"
  }`;
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.detail}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export default function QuotationPdf({
  quotation,
  logoDataUrl,
  signatureDataUrl,
}: QuotationPdfProps) {
  const items = quotation.quotation_items ?? [];

  return (
    <Document
      title={`${quotation.quote_number} - PlantGrid Quotation`}
      author="PlantGrid (Pty) Ltd"
      subject="Plant and equipment hire quotation"
      creator="PlantGrid"
    >
      <Page size="A4" style={styles.page} wrap>
        <View style={styles.header}>
          <View style={styles.logoColumn}>
            {logoDataUrl ? (
              <Image src={logoDataUrl} style={styles.logo} />
            ) : (
              <Text style={{ fontSize: 19, fontFamily: "Helvetica-Bold" }}>
                PlantGrid
              </Text>
            )}

            <Text style={styles.companyDetails}>PlantGrid (Pty) Ltd</Text>
            <Text style={styles.companyDetails}>www.plantgrid.co.za</Text>
            <Text style={styles.companyDetails}>info@plantgrid.co.za</Text>
            <Text style={styles.companyDetails}>+27 69 834 3972</Text>
          </View>

          <View style={styles.quoteColumn}>
            <Text style={styles.eyebrow}>Customer quotation</Text>
            <Text style={styles.quoteNumber}>{quotation.quote_number}</Text>
            <Text style={styles.revision}>
              Revision {quotation.revision}
            </Text>

            {quotation.status === "draft" && (
              <Text style={styles.draft}>DRAFT - NOT ISSUED</Text>
            )}
          </View>
        </View>

        <View style={[styles.section, styles.twoColumns]}>
          <View style={styles.halfColumn}>
            <Text style={styles.sectionLabel}>Prepared for</Text>
            <Text style={styles.customerName}>
              {quotation.customer_name}
            </Text>
            <Text style={styles.secondaryText}>
              {quotation.customer_email}
            </Text>
            {quotation.customer_phone ? (
              <Text style={styles.secondaryText}>
                {quotation.customer_phone}
              </Text>
            ) : null}
          </View>

          <View style={styles.halfColumn}>
            <Text style={styles.sectionLabel}>Project site</Text>
            <Text style={styles.secondaryText}>
              {quotation.site_address || "Not specified"}
            </Text>
            {quotation.site_postcode ? (
              <Text style={styles.secondaryText}>
                {quotation.site_postcode}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.detailsGrid}>
          <Detail
            label="Quotation date"
            value={formatDate(quotation.created_at)}
          />
          <Detail
            label="Valid until"
            value={formatDate(quotation.validity_date)}
          />
          <Detail
            label="Hire starts"
            value={formatDate(quotation.start_date)}
          />
          <Detail
            label="Hire ends"
            value={formatDate(quotation.end_date)}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>Quotation breakdown</Text>
          <Text style={styles.subheading}>
            Pricing is shown in South African rand (ZAR).
          </Text>

          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderText, styles.descriptionColumn]}>
                Description
              </Text>
              <Text
                style={[
                  styles.tableHeaderText,
                  styles.quantityColumn,
                ]}
              >
                Qty
              </Text>
              <Text style={[styles.tableHeaderText, styles.rateColumn]}>
                Rate
              </Text>
              <Text style={[styles.tableHeaderText, styles.amountColumn]}>
                Amount
              </Text>
            </View>

            {items.map((item) => (
              <View key={item.id} style={styles.tableRow} wrap={false}>
                <View style={styles.descriptionColumn}>
                  <Text style={styles.itemDescription}>
                    {item.description}
                  </Text>
                  <Text style={styles.itemMeta}>
                    {itemTypeLabel(item)}
                  </Text>
                  <Text style={styles.itemMeta}>
                    {rateDescription(item)}
                  </Text>
                </View>

                <Text style={[styles.cellText, styles.quantityColumn]}>
                  {item.quantity}
                </Text>

                <Text style={[styles.cellText, styles.rateColumn]}>
                  {money.format(Number(item.customer_rate || 0))}
                </Text>

                <Text style={[styles.amountText, styles.amountColumn]}>
                  {money.format(Number(item.line_total || 0))}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.totalsContainer}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>
                Subtotal excluding VAT
              </Text>
              <Text style={styles.totalValue}>
                {money.format(Number(quotation.subtotal_excl_vat || 0))}
              </Text>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>VAT</Text>
              <Text style={styles.totalValue}>
                {money.format(Number(quotation.vat_amount || 0))}
              </Text>
            </View>

            <View style={styles.grandTotal}>
              <Text style={styles.grandTotalLabel}>Total payable</Text>
              <Text style={styles.grandTotalValue}>
                {money.format(Number(quotation.total_incl_vat || 0))}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.notes}>
          <Text style={[styles.sectionLabel, { color: "#27272a" }]}>
            Quotation notes
          </Text>
          <Text style={styles.note}>
            • This quotation is valid until{" "}
            {formatDate(quotation.validity_date)}.
          </Text>
          <Text style={styles.note}>
            • Equipment availability remains subject to supplier confirmation.
          </Text>
          <Text style={styles.note}>
            • The hire arrangement is{" "}
            {quotation.hire_type?.toUpperCase() || "AS QUOTED"}.
          </Text>
          <Text style={styles.note}>
            • Any additional work, time, transport or charges not included in
            this quotation must be agreed separately.
          </Text>
        </View>

        <View style={styles.signatures} wrap={false}>
          <View style={styles.signatureColumn}>
            <Text style={styles.sectionLabel}>
              Prepared and authorised by
            </Text>

            <View style={styles.signatureImageWrap}>
              {signatureDataUrl ? (
                <Image
                  src={signatureDataUrl}
                  style={styles.signatureImage}
                />
              ) : null}
            </View>

            <Text style={styles.signatoryName}>
              {quotation.signatory_name || "Authorised representative"}
            </Text>
            <Text style={styles.signatoryRole}>
              {quotation.signatory_designation || "PlantGrid South Africa"}
            </Text>
          </View>

          <View style={styles.signatureColumn}>
            <Text style={styles.sectionLabel}>Customer acceptance</Text>
            <View style={styles.signatureLine} />
            <Text style={styles.signatoryRole}>Name and signature</Text>
            <View style={[styles.signatureLine, { height: 24 }]} />
            <Text style={styles.signatoryRole}>Date</Text>
          </View>
        </View>

        <Text
          style={styles.footer}
          fixed
          render={({ pageNumber, totalPages }) =>
            `PlantGrid (Pty) Ltd  |  www.plantgrid.co.za  |  info@plantgrid.co.za     PAGE ${pageNumber} OF ${totalPages}`
          }
        />
      </Page>
    </Document>
  );
}
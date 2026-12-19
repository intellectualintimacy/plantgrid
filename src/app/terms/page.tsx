// src/app/terms/page.tsx
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { ArrowLeft, Shield, FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Standard Conditions of Plant Hire | PlantGrid South Africa",
  description: "Standard commercial terms and conditions governing equipment hire through PlantGrid South Africa.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-300 font-sans antialiased selection:bg-amber-400 selection:text-black">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-zinc-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-5xl items-center justify-between px-6">
          <Link href="/" className="inline-flex items-center gap-3 group">
            <div className="relative flex items-center rounded-lg bg-white/95 px-3 py-1.5 shadow-md border border-white/20 transition-all duration-300 group-hover:bg-white">
              <Image
                src="/PlantGrid_Logo.png"
                alt="PlantGrid South Africa"
                width={140}
                height={35}
                className="h-7 w-auto object-contain"
              />
            </div>
          </Link>
          <Link
            href="/#fleet"
            className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Return to Fleet</span>
          </Link>
        </div>
      </header>

      {/* Main Document Body */}
      <main className="mx-auto max-w-4xl px-6 py-16 space-y-12">
        {/* Document Header */}
        <div className="border-b border-white/10 pb-8 space-y-3 font-mono">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-amber-400">
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white font-sans">
            Standard Conditions of Plant Hire
          </h1>
        </div>

        {/* Legal Text Content */}
        <article className="space-y-10 text-sm leading-relaxed font-sans text-zinc-300">
          {/* 1.1 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.1 Parties and Application
            </h2>
            <p>
              These Standard Conditions of Plant Hire ("Conditions") govern the hire of construction plant, machinery and associated equipment arranged and supplied by PlantGrid South Africa ("PlantGrid") to the customer identified in the applicable quotation, booking confirmation or order ("Contractor").
            </p>
            <p>PlantGrid and the Contractor are together referred to as "the Parties".</p>
            <p>
              These Conditions must be read with the applicable quotation, booking confirmation, equipment schedule and any written special conditions accepted by PlantGrid. In the event of a conflict, the following order of precedence applies:
            </p>
            <ol className="list-decimal pl-6 space-y-1 text-zinc-400 font-mono text-xs">
              <li>Signed special conditions for the specific hire.</li>
              <li>PlantGrid's written booking confirmation and equipment schedule.</li>
              <li>The quotation accepted by the Contractor.</li>
              <li>These Conditions.</li>
            </ol>
            <p>
              A booking is not confirmed merely because the Contractor submits an enquiry or request through the platform. A booking becomes binding when PlantGrid issues written confirmation identifying the equipment, hire period, rates, delivery arrangements and applicable conditions.
            </p>
          </section>

          {/* 1.2 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.2 Definitions
            </h2>
            <p>For purposes of these Conditions:</p>
            <ul className="list-disc pl-6 space-y-2 text-zinc-400">
              <li>
                <strong className="text-white">"Equipment"</strong> means the machinery, plant, attachments, accessories and associated items described in the booking confirmation.
              </li>
              <li>
                <strong className="text-white">"Dry Hire"</strong> means hire of Equipment without an operator supplied by the equipment owner or PlantGrid.
              </li>
              <li>
                <strong className="text-white">"Wet Hire"</strong> means hire of Equipment together with an operator supplied under the booking.
              </li>
              <li>
                <strong className="text-white">"Supplier"</strong> means the independent equipment owner or authorised plant-hire business from which PlantGrid procures the Equipment.
              </li>
              <li>
                <strong className="text-white">"Hire Period"</strong> means the period commencing on the agreed commencement date and time and ending in accordance with the off-hire procedure in clause 1.12.
              </li>
              <li>
                <strong className="text-white">"Site"</strong> means the delivery or operating location specified by the Contractor and accepted by PlantGrid.
              </li>
              <li>
                <strong className="text-white">"Off-Hire Notice"</strong> means a request submitted through the PlantGrid digital off-hire facility or another approved written channel.
              </li>
              <li>
                <strong className="text-white">"Operating Hours"</strong> means the permitted machine operating hours, if any, specified in the quotation or equipment schedule.
              </li>
              <li>
                <strong className="text-white">"Hired-In Plant Insurance"</strong> means insurance specifically covering the Contractor's liability for hired-in plant, including the Equipment, for the relevant hire period and risks.
              </li>
            </ul>
          </section>

          {/* 1.3 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.3 PlantGrid's Role
            </h2>
            <ol className="list-decimal pl-6 space-y-2">
              <li>PlantGrid contracts with the Contractor in its own name for the equipment-hire transaction.</li>
              <li>PlantGrid sources Equipment from independent Suppliers and manages the customer-facing quotation, booking coordination, payment administration and communication process.</li>
              <li>The Supplier may be responsible for delivery, collection, maintenance, repairs, operators and other fulfilment obligations as recorded in the booking confirmation.</li>
              <li>Unless expressly agreed in writing, PlantGrid does not own the Equipment and does not represent that it is the manufacturer, maintenance contractor or insurer of the Equipment.</li>
              <li>The Contractor must direct booking-related communication, payment and operational requests through PlantGrid's designated channels. This does not prevent communication reasonably necessary for immediate site safety, emergency response or equipment operation.</li>
              <li>Nothing in these Conditions excludes any responsibility that applicable law places directly on PlantGrid.</li>
            </ol>
          </section>

          {/* 1.4 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.4 Quotations, Rates and Payment
            </h2>
            <ol className="list-decimal pl-6 space-y-2">
              <li>
                Each quotation must specify, where applicable:
                <ul className="list-disc pl-6 mt-1 space-y-1 text-zinc-400">
                  <li>Equipment description and specifications;</li>
                  <li>Hire rate and charging basis;</li>
                  <li>Minimum hire period;</li>
                  <li>Dry Hire or Wet Hire classification;</li>
                  <li>Operating-hour limits and overtime rates;</li>
                  <li>Delivery, mobilisation, demobilisation and collection charges;</li>
                  <li>Fuel and consumables arrangements;</li>
                  <li>Operator charges, where applicable;</li>
                  <li>VAT treatment;</li>
                  <li>Deposit, credit or payment requirements; and</li>
                  <li>Any special site, insurance or operational requirements.</li>
                </ul>
              </li>
              <li>Unless expressly stated otherwise, hire rates are exclusive of VAT.</li>
              <li>The Contractor is liable for the charges set out in the accepted quotation and any additional charges authorised in writing or otherwise properly incurred under these Conditions.</li>
              <li>PlantGrid may require payment in advance, a deposit, credit approval or other reasonable security before dispatch.</li>
              <li>Invoices are payable by the due date stated on the invoice. A disputed invoice must be challenged in writing, with reasons and supporting information, within five business days of receipt. The Contractor must pay all undisputed amounts by the due date.</li>
              <li>PlantGrid may suspend future deliveries or bookings where amounts are overdue, subject to applicable law and the terms of any agreed credit facility.</li>
              <li>No Supplier's internal wholesale rate or commercial arrangement with PlantGrid forms part of the Contractor's agreement unless expressly disclosed in writing.</li>
            </ol>
          </section>

          {/* 1.5 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.5 Equipment Suitability and Site Information
            </h2>
            <ol className="list-decimal pl-6 space-y-2">
              <li>The Contractor is responsible for providing accurate information about the intended application, ground conditions, access, working environment, required capacity, lifting or digging depth, reach, load requirements and other relevant site conditions.</li>
              <li>The Contractor must ensure that the selected Equipment is suitable for the intended application, taking into account the specifications provided and any advice expressly given by PlantGrid or the Supplier.</li>
              <li>PlantGrid may request further information or decline to confirm a booking where the intended use or site conditions are unclear or present an unacceptable safety or operational risk.</li>
              <li>The Contractor must disclose known underground services, overhead power lines, restricted access, unstable ground, hazardous substances, confined spaces, steep gradients and other material hazards before delivery.</li>
              <li>The Contractor must not use Equipment beyond its rated capacity, manufacturer specifications or permitted operating conditions.</li>
              <li>The Contractor must not modify, relocate, sub-hire, lend, pledge or otherwise dispose of the Equipment without prior written approval from PlantGrid and, where necessary, the Supplier.</li>
            </ol>
          </section>

          {/* 1.6 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.6 Dry Hire Responsibilities
            </h2>
            <p>Unless the booking confirmation provides otherwise, the following responsibilities apply to Dry Hire:</p>
            <div className="space-y-4 pl-4 border-l-2 border-white/10">
              <div>
                <h3 className="font-bold text-white font-mono text-xs uppercase">Contractor Responsibilities:</h3>
                <ul className="list-disc pl-6 space-y-1 text-zinc-400 mt-1">
                  <li>Provide suitably trained, competent and authorised operators.</li>
                  <li>Verify that operators hold the licences, certificates, training and experience required by applicable law and the nature of the work.</li>
                  <li>Conduct appropriate pre-start inspections and daily checks.</li>
                  <li>Operate the Equipment in accordance with manufacturer instructions, applicable safety requirements and site rules.</li>
                  <li>Provide and manage diesel, lubricants, AdBlue and other consumables, unless the quotation states otherwise.</li>
                  <li>Secure the Equipment against theft, unauthorised use, vandalism and avoidable damage.</li>
                  <li>Keep the Equipment within the approved Site and permitted operating conditions.</li>
                  <li>Immediately report breakdowns, defects, accidents, theft, damage or unsafe conditions to PlantGrid.</li>
                  <li>Ensure that the Equipment is accessible for inspection, maintenance, repair and collection.</li>
                  <li>Maintain all site controls and supervision necessary for safe use.</li>
                </ul>
              </div>

              <div>
                <h3 className="font-bold text-white font-mono text-xs uppercase">Supplier Responsibilities:</h3>
                <ul className="list-disc pl-6 space-y-1 text-zinc-400 mt-1">
                  <li>Delivering Equipment in a serviceable condition, reasonably fit for the agreed purpose and accompanied by the agreed accessories.</li>
                  <li>Disclosing known material defects.</li>
                  <li>Providing relevant operating instructions and safety information available to it.</li>
                  <li>Performing maintenance and repairs attributable to ordinary wear, mechanical failure or pre-existing defects, subject to the booking terms.</li>
                  <li>Providing agreed technical support and repair services.</li>
                  <li>Collecting the Equipment at the end of the Hire Period, where collection is part of the agreed service.</li>
                </ul>
              </div>

              <div>
                <h3 className="font-bold text-white font-mono text-xs uppercase">PlantGrid Responsibilities:</h3>
                <p className="text-zinc-400 mt-1">
                  PlantGrid coordinates the booking and communicates reported operational issues to the Supplier. PlantGrid does not undertake mechanical repairs unless separately agreed in writing.
                </p>
              </div>
            </div>
          </section>

          {/* 1.7 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.7 Wet Hire Responsibilities
            </h2>
            <p>Where Wet Hire is confirmed:</p>
            <ol className="list-decimal pl-6 space-y-2">
              <li>The Supplier must provide the agreed operator, who must be competent, appropriately trained and legally authorised to operate the Equipment.</li>
              <li>The Supplier is responsible for the employment, remuneration, supervision, discipline and employment-related obligations of its operator, unless the booking expressly establishes a different lawful arrangement.</li>
              <li>The Supplier must ensure that the operator receives appropriate safety instructions and uses the Equipment in accordance with manufacturer requirements and applicable law.</li>
              <li>The Contractor remains responsible for site induction, site-specific hazards, work sequencing, access, traffic management, coordination with other contractors and the overall safety of the construction site to the extent imposed by law or agreed in the booking.</li>
              <li>The Contractor may provide reasonable work instructions concerning the required project outcome, location and sequencing. It must not require an operator to perform unsafe, unlawful or technically inappropriate work.</li>
              <li>The Contractor must not dismiss, discipline or materially alter the Supplier's operator's employment conditions. Concerns about performance must be reported to PlantGrid and the Supplier.</li>
              <li>The Supplier remains responsible for its operator's conduct, negligence and employment obligations to the extent legally attributable to the Supplier.</li>
              <li>The Contractor remains responsible for loss or damage caused by its own negligence, unlawful instructions, unsafe site conditions or breach of these Conditions.</li>
              <li>Diesel and consumables must be allocated in the booking confirmation. If the quotation is silent, the Contractor must not assume that fuel is included in the Wet Hire rate.</li>
            </ol>
          </section>

          {/* 1.8 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.8 Insurance and Hired-In Plant Verification
            </h2>
            <div className="bg-amber-400/10 border border-amber-400/30 rounded p-3 text-xs font-mono text-amber-300">
              Insurance verification is a mandatory pre-mobilisation condition.
            </div>
            <ol className="list-decimal pl-6 space-y-2">
              <li>Before Equipment is dispatched or loaded for transport, the Contractor must provide evidence of valid Hired-In Plant Insurance acceptable to PlantGrid for the relevant Equipment, hire value, Hire Period and operating location.</li>
              <li>
                The evidence must identify or clearly cover:
                <ul className="list-disc pl-6 mt-1 space-y-1 text-zinc-400">
                  <li>The insured Contractor or relevant insured entity;</li>
                  <li>Hired-in plant cover;</li>
                  <li>The relevant Equipment or an adequately defined class of Equipment;</li>
                  <li>The insured value or applicable limit;</li>
                  <li>The geographical and operational scope;</li>
                  <li>The period of cover;</li>
                  <li>Applicable excesses and exclusions; and</li>
                  <li>Any required endorsements or extensions.</li>
                </ul>
              </li>
              <li>Where required by PlantGrid or the Supplier, the Contractor must provide the full policy schedule, relevant wording, certificate of insurance and proof of premium payment.</li>
              <li>PlantGrid may request confirmation directly from the insurer or broker, with the Contractor's cooperation.</li>
              <li>The Contractor must disclose exclusions relating to theft, overturning, underground work, water damage, operator negligence, unattended machinery, transportation or any other material risk relevant to the intended use.</li>
              <li>PlantGrid's review of insurance documents is an administrative verification only. It does not constitute insurance advice, a guarantee of cover or confirmation that every possible claim will be paid.</li>
              <li>The Contractor must maintain required insurance throughout the Hire Period and provide updated proof if cover expires, is cancelled, materially altered or becomes invalid.</li>
              <li>PlantGrid may withhold dispatch, suspend delivery or require additional security if acceptable proof of cover is not provided.</li>
              <li>The Contractor remains liable for its contractual obligations notwithstanding any insurance policy or claim.</li>
            </ol>
          </section>

          {/* 1.9 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.9 Delivery, Mobilisation and Acceptance
            </h2>
            <ol className="list-decimal pl-6 space-y-2">
              <li>Delivery and collection arrangements must be stated in the booking confirmation.</li>
              <li>Unless otherwise agreed, transportation is charged separately from the Equipment hire rate.</li>
              <li>The party responsible for arranging and paying transportation must be identified in the booking confirmation.</li>
              <li>The Contractor must ensure that the Site is accessible, safe and ready to receive the Equipment.</li>
              <li>The Contractor must provide suitable access roads, unloading areas, ground conditions and any required lifting or offloading facilities.</li>
              <li>
                On delivery, the Contractor or its authorised site representative must inspect the Equipment and record:
                <ul className="list-disc pl-6 mt-1 space-y-1 text-zinc-400">
                  <li>Delivery date and time;</li>
                  <li>Machine hours or meter reading;</li>
                  <li>Visible condition;</li>
                  <li>Accessories and attachments;</li>
                  <li>Existing damage or defects; and</li>
                  <li>Any delivery-related concerns.</li>
                </ul>
              </li>
              <li>Photographs, delivery notes, digital acceptance records and machine-hour readings may be used as evidence of delivery condition.</li>
              <li>The Contractor must report visible defects or discrepancies immediately and, where reasonably possible, before operating the Equipment.</li>
              <li>Signing a delivery note does not waive rights in respect of latent defects or defects that could not reasonably have been identified during an ordinary delivery inspection.</li>
              <li>The Contractor must not commence operation where the Equipment appears unsafe or materially different from the confirmed booking.</li>
            </ol>
          </section>

          {/* 1.10 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.10 Safe Operation and Legal Compliance
            </h2>
            <ol className="list-decimal pl-6 space-y-2">
              <li>Each Party must comply with applicable South African occupational health and safety legislation, regulations, site rules and lawful directions.</li>
              <li>The Contractor must ensure that its site is appropriately managed and that persons using or working near the Equipment are protected against foreseeable risks.</li>
              <li>The Contractor must not permit an unauthorised, untrained or impaired person to operate the Equipment.</li>
              <li>The Supplier must provide relevant machine-specific safety information and ensure that any operator it supplies is competent for the task.</li>
              <li>Each Party must cooperate in incident investigations and provide relevant records.</li>
              <li>A Party may immediately stop operation where it reasonably believes that continued operation presents a material safety risk.</li>
              <li>No provision of this Agreement transfers or excludes a statutory health and safety duty that the law places on a particular person.</li>
            </ol>
          </section>

          {/* 1.11 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.11 Breakdown, Defects and Downtime
            </h2>
            <ol className="list-decimal pl-6 space-y-2">
              <li>The Contractor must immediately stop using Equipment that is defective, unsafe or experiencing a material malfunction and notify PlantGrid.</li>
              <li>PlantGrid will coordinate communication with the Supplier and record the incident.</li>
              <li>The Supplier must respond in accordance with the breakdown response commitment recorded in the booking confirmation or applicable supplier agreement.</li>
              <li>The parties must agree whether the appropriate remedy is repair, replacement, a rate adjustment, cancellation or another reasonable arrangement.</li>
              <li>Hire charges during breakdown periods will be treated in accordance with the booking confirmation and the cause of the breakdown. No charge will be imposed for a period where the Equipment is unusable due to a Supplier-attributable defect or failure, to the extent required by the agreed terms and applicable law.</li>
              <li>The Contractor must not arrange unauthorised repairs or incur repair costs on behalf of PlantGrid or the Supplier without prior written approval, except where immediate action is reasonably necessary to prevent imminent injury or serious property damage.</li>
              <li>Nothing in this clause limits a Party's liability for negligence, fraud or any liability that cannot lawfully be excluded.</li>
            </ol>
          </section>

          {/* 1.12 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.12 Digital Off-Hire and Cessation of Hire Charges
            </h2>
            <div className="bg-amber-400/10 border border-amber-400/30 rounded p-3 text-xs font-mono text-amber-300">
              PlantGrid's Digital Off-Hire protocol is the controlling administrative record for the cessation of hire charges.
            </div>
            <ol className="list-decimal pl-6 space-y-2">
              <li>The Contractor must submit an Off-Hire Notice through the designated PlantGrid digital off-hire facility or another channel expressly approved by PlantGrid.</li>
              <li>The notice must identify the booking, Equipment, Site, requesting person and intended off-hire time.</li>
              <li>PlantGrid's system must generate a date-and-time record when the Off-Hire Notice is successfully submitted and accepted by the system.</li>
              <li>The <strong>off-hire timestamp recorded by the PlantGrid system</strong> is the effective time at which ordinary hire charges stop accruing.</li>
              <li>PlantGrid may issue an acknowledgement or confirmation to the Contractor. The acknowledgement must identify the recorded off-hire timestamp.</li>
              <li>The Supplier may subsequently arrange collection, inspection and demobilisation. Collection delays after the effective off-hire timestamp do not, by themselves, extend ordinary hire charges.</li>
              <li>The Contractor remains responsible for keeping the Equipment safe and available for collection after off-hire, and for loss or damage occurring during its continued custody to the extent legally attributable to the Contractor.</li>
              <li>If the digital system is unavailable, the Contractor must submit an Off-Hire Notice to the approved emergency email or WhatsApp channel specified in the booking confirmation. The effective time will be the timestamp at which that channel receives the notice, provided the message clearly identifies the booking and Equipment.</li>
              <li>A message that is incomplete, sent to an unapproved channel or cannot reasonably be linked to the booking may require clarification. PlantGrid must not unreasonably delay recording a sufficiently clear notice.</li>
              <li>The off-hire process does not automatically cancel outstanding charges, authorised overtime, damage claims, missing accessories, fuel charges or other amounts accrued before the effective off-hire timestamp.</li>
              <li>The Contractor should retain the digital confirmation for its records.</li>
            </ol>
          </section>

          {/* 1.13 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.13 Loss, Theft and Damage
            </h2>
            <ol className="list-decimal pl-6 space-y-2">
              <li>The Contractor must immediately notify PlantGrid of theft, attempted theft, loss, vandalism, accident or material damage.</li>
              <li>The Contractor must take reasonable steps to secure the Equipment, preserve evidence and prevent further damage.</li>
              <li>The Contractor must report theft or suspected criminal conduct to the South African Police Service where appropriate and provide the case number to PlantGrid.</li>
              <li>The Contractor is responsible for loss or damage to the extent caused by its negligence, breach of contract, misuse, unauthorised operation or failure to take reasonable care.</li>
              <li>The Contractor is not automatically liable for ordinary wear and tear, latent defects or loss caused solely by a Supplier's negligence.</li>
              <li>Insurance proceeds, excesses, exclusions and uninsured losses will be dealt with under the relevant insurance policy and the allocation of responsibility under these Conditions.</li>
              <li>No Party may recover the same loss twice.</li>
            </ol>
          </section>

          {/* 1.14 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.14 Cancellation and Extensions
            </h2>
            <ol className="list-decimal pl-6 space-y-2">
              <li>Cancellation charges, minimum hire periods and notice requirements must be stated in the quotation or booking confirmation.</li>
              <li>A request to extend the Hire Period must be submitted before the scheduled end date.</li>
              <li>An extension is subject to Equipment availability and written confirmation from PlantGrid.</li>
              <li>The Contractor may not assume that the Equipment is available for an extension merely because it remains on Site.</li>
              <li>PlantGrid may cancel or suspend a booking where the Supplier cannot fulfil it, subject to reasonable efforts to source replacement Equipment and any applicable refund or remedy.</li>
              <li>Where a Contractor cancels, any cancellation charge must be reasonable, disclosed in advance and consistent with applicable law.</li>
            </ol>
          </section>

          {/* 1.15 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.15 Indemnities and Limitation of Liability
            </h2>
            <ol className="list-decimal pl-6 space-y-2">
              <li>Each Party indemnifies the other against direct loss, damage, liability and reasonable costs to the extent arising from its own negligence, wilful misconduct, unlawful conduct or material breach of these Conditions.</li>
              <li>
                The Contractor indemnifies PlantGrid and the Supplier against third-party claims to the extent arising from:
                <ul className="list-disc pl-6 mt-1 space-y-1 text-zinc-400">
                  <li>Unsafe Site conditions under the Contractor's control;</li>
                  <li>Negligent or unauthorised operation by Contractor personnel;</li>
                  <li>Unlawful instructions or misuse;</li>
                  <li>Failure to disclose material site hazards; or</li>
                  <li>The Contractor's breach of its insurance obligations.</li>
                </ul>
              </li>
              <li>The Supplier remains responsible for claims arising from its own negligence, defective maintenance, operator conduct or breach of its obligations.</li>
              <li>No indemnity applies to the extent that the loss was caused by the negligence, unlawful conduct or breach of the party seeking indemnification.</li>
              <li>Neither Party excludes liability for fraud, wilful misconduct, gross negligence where exclusion is prohibited, death or personal injury caused by negligence, or any liability that cannot lawfully be excluded.</li>
              <li>Subject to the preceding provisions, any agreed financial cap must be expressly recorded in the booking confirmation or a signed special condition. No blanket cap is implied by this clause.</li>
            </ol>
          </section>

          {/* 1.16 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.16 Suspension and Termination
            </h2>
            <p>PlantGrid may suspend or terminate a booking where:</p>
            <ul className="list-disc pl-6 space-y-1 text-zinc-400">
              <li>The Contractor fails to pay amounts due;</li>
              <li>Required insurance is not maintained;</li>
              <li>Equipment is used unsafely or unlawfully;</li>
              <li>The Contractor materially breaches these Conditions;</li>
              <li>The Site becomes unsafe or inaccessible; or</li>
              <li>Continued performance would expose a Party to material legal or operational risk.</li>
            </ul>
            <p>
              Where reasonably practicable, PlantGrid will provide notice and an opportunity to remedy the breach. Immediate suspension may be appropriate where safety, theft, serious damage or legal compliance is at risk. Termination does not extinguish accrued payment obligations, valid damage claims or provisions intended to survive termination.
            </p>
          </section>

          {/* 1.17 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.17 Disputes and Governing Law
            </h2>
            <ol className="list-decimal pl-6 space-y-2">
              <li>The Parties must first attempt to resolve disputes through good-faith commercial discussions between authorised representatives.</li>
              <li>If unresolved within ten business days, either Party may refer the dispute to mediation by agreement.</li>
              <li>Nothing prevents a Party from seeking urgent interim relief from a competent court.</li>
              <li>These Conditions are governed by the laws of the Republic of South Africa.</li>
              <li>Subject to applicable law, the Parties consent to the jurisdiction of the competent courts of South Africa.</li>
            </ol>
          </section>

          {/* 1.18 */}
          <section className="space-y-3 border-t border-white/10 pt-6">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              1.18 Acceptance
            </h2>
            <p>
              By signing a booking confirmation, accepting delivery, or otherwise proceeding with a confirmed hire, the Contractor acknowledges that it has received and accepted these Conditions, subject to applicable law.
            </p>
            <p className="text-xs font-mono text-zinc-500">
              Contractor details and electronic signature records are captured in the PlantGrid booking confirmation and digital handover logs.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
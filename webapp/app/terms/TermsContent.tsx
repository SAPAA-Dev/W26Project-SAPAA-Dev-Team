
"use client";

import { ArrowLeft, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import UserNavBar from "@/components/HeaderDropdown";

export default function TermsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get("from");
  const returnTo = from?.startsWith('/') && !from.startsWith('//') && !/[\\\r\n\t]/.test(from)
    ? from
    : '/sites';


  return (
    <div className="min-h-screen bg-page-cream flex flex-col">
      
      <header className="classic-header-gradient text-white">
        <div className="max-w-5xl mx-auto px-4 py-6 flex items-center gap-4">
          <button
            onClick={() => router.push(returnTo)}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-2xl font-bold">Terms & Conditions</h1>
            <p className="text-border-soft text-sm">
              SAPAA Site Inspection Reports
            </p>
          </div>
          {/* 5.0.4 AT3: sign out from this page too. */}
          <div className="ml-auto -mt-4"><UserNavBar /></div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8">
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
          
          <div className="p-6 border-b border-border-soft flex items-center gap-3">
            <div className="w-10 h-10 bg-page-cream rounded-full flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-brand-primary" />
            </div>
            <h2 className="text-xl font-bold text-brand-deep">
              Usage Agreement
            </h2>
          </div>

            <div className="p-6 space-y-10 text-text-muted leading-relaxed text-sm sm:text-base">
            <section className="space-y-2">
                <h3 className="text-lg font-bold text-brand-deep">
                1. Accuracy of Information
                </h3>
                <p>
                By submitting a Site Inspection Report, you confirm that you have read through the terms and conditions,
                and understand SAPAA is not liable for the safety
                of non-SAPAA members. Please do consider joining SAPAA if you are passionate about Alberta’s Protected/Natural Areas.

                </p>
            </section>
            <section className="space-y-4">
                <h3 className="text-lg font-bold text-brand-deep">
                2. Important Emergency & Safety Information
                </h3>

                <p>
                This reporting system is <strong>not</strong> intended for emergencies.
                If you encounter any of the situations below, please use the appropriate
                contact instead:
                </p>

                <ul className="list-disc pl-6 space-y-3">
                <li>
                    <strong>Emergency situations:</strong> Call <strong>911</strong> or
                    contact your local RCMP or police detachment.
                </li>
                <li>
                    <strong>Significant damage or disturbances on public land:</strong>{" "}
                    Report illegal activity or public safety issues by calling{" "}
                    <a
                    href="https://www.alberta.ca/report-illegal-activity-call-310-land"
                    target="_blank"
                    className="underline text-brand-primary"
                    >
                    310-LAND
                    </a>.
                </li>
                <li>
                    <strong>Poaching or wildlife concerns:</strong>{" "}
                    Report suspicious or illegal hunting, fishing, or dangerous wildlife
                    encounters{" "}
                    <a
                    href="https://www.alberta.ca/report-poacher"
                    target="_blank"
                    className="underline text-brand-primary"
                    >
                    online
                    </a>{" "}
                    or by phone at <strong>1-800-642-3800</strong>.
                </li>
                </ul>
            </section>
            <section className="space-y-4">
                <h3 className="text-lg font-bold text-brand-deep">
                3. Volunteering, Privacy, and Your Data
                </h3>

                <p>
                In Alberta, volunteers fall under the Occupational Health and Safety Act
                as unpaid employees. Please read the following carefully:
                </p>

                <ol className="list-decimal pl-6 space-y-3">
                <li>
                    <strong>You are not a SAPAA volunteer.</strong> SAPAA is not asking you
                    to conduct inspections of protected areas.
                </li>
                <li>
                    <strong>Submitting a report is optional.</strong> If you independently
                    visited a protected area, you may choose to document your visit.
                </li>
                <li>
                    <strong>Your privacy matters.</strong> Personal information you share
                    with SAPAA (such as name, email, and phone number) is protected and not
                    resold.
                </li>
                <li>
                    <strong>Government of Alberta access:</strong> Relevant government
                    departments may receive the report, including your name and contact
                    details. Once shared, the Government of Alberta is responsible for
                    protecting that data.
                </li>
                <li>
                    <strong>Limited SAPAA member access:</strong> Select SAPAA members may
                    view reports under strict privacy agreements.
                </li>
                <li>
                    <strong>Optional tools:</strong> You may use{" "}
                    <a
                    href="https://www.inaturalist.org/"
                    target="_blank"
                    className="underline text-brand-primary"
                    >
                    iNaturalist.ca
                    </a>{" "}
                    to document plants and wildlife. It is free and widely used.
                    Future support for{" "}
                    <a
                    href="https://ebird.org/home"
                    target="_blank"
                    className="underline text-brand-primary"
                    >
                    eBird.ca
                    </a>{" "}
                    may be added in 2026 or 2027.
                </li>
                </ol>

                <div className="bg-page-cream p-4 rounded-xl space-y-2">
                <p className="font-semibold text-brand-deep">
                    Administrative Notes
                </p>
                <ul className="list-disc pl-6 space-y-2">
                    <li>
                    <strong>Revisions:</strong> You will receive a copy of your submission.
                    If changes are needed, contact{" "}
                    <a
                        href="mailto:webmaster@sapaastewards.com"
                        className="underline text-brand-primary"
                    >
                        webmaster@sapaastewards.com
                    </a>.
                    </li>
                    <li>
                    <strong>Multiple visits:</strong> Submit a separate report for each
                    site visit.
                    </li>
                    <li>
                    <strong>Editorial control:</strong> SAPAA reserves editorial control
                    over published reporting.
                    </li>
                </ul>
                </div>
            </section>
            <section className="space-y-4">
                <h3 className="text-lg font-bold text-brand-deep">
                4. Types of Contributors
                </h3>

                <ol className="list-decimal pl-6 space-y-3">
                <li>
                    <strong>Casual Visitor:</strong> You noticed something and wish to report
                    it. Use the <em>Simple Site Inspection Form</em>.
                </li>
                <li>
                    <strong>Organizations:</strong> Groups caring for a specific site may
                    use these forms if no other reporting system exists.
                </li>
                <li>
                    <strong>Full Contributor:</strong> Individuals with relevant expertise
                    may submit full inspection reports.
                </li>
                </ol>
            </section>
            <section className="space-y-4">
                <h3 className="text-lg font-bold text-brand-deep">
                5. Photograph & File Naming Guidelines
                </h3>

                <p>
                SAPAA welcomes photos, videos, audio files, and location data. Please
                follow these simple guidelines:
                </p>

                <ul className="list-disc pl-6 space-y-2">
                <li>
                    <strong>File name format:</strong>{" "}
                    <code className="bg-page-cream px-1 rounded">
                    WHERE_WHEN_WHO_IDENTIFIER
                    </code>
                </li>
                <li>
                    <strong>Good example:</strong> BilbyNA_2098-12-31_JSmith_PineForest
                </li>
                <li>
                    <strong>Not recommended:</strong> IMG_1234
                </li>
                <li>
                    Resize images to no more than 1,000 pixels on the longest side.
                </li>
                <li>
                    Crop unnecessary background — focus on the subject.
                </li>
                <li>
                    Captions may include subject, site, date, and photographer name.
                </li>
                <li>
                    Watermarks are allowed.
                </li>
                </ul>
            </section>
            <section className="space-y-2">
                <h3 className="text-lg font-bold text-brand-deep">
                6. Notes and Further Reading
                </h3>
                <p>
                To better understand how Alberta’s Occupational Health and Safety
                legislation may apply, visit: <a
                        href="https://myorgbio.org/2023/11/22/notes-about-a-safe-space-ohs-and-the-non-profit/"
                        className="underline text-brand-primary"
                    >Notes About a Safe Space 
                – OHS and the Non-Profit | Organizational Biology.
                </a> 
                </p>
            </section>

            </div>

          <div className="p-6 border-t border-border-soft bg-page-cream/60 flex flex-col sm:flex-row gap-3 sm:justify-between">
            <p className="text-xs text-text-muted">
              Last updated: January 2026
            </p>
            <button
            onClick={() => router.push(returnTo)}
            className="text-sm font-semibold text-brand-primary underline hover:text-brand-deep transition-colors"
            >
            Return to application
            </button>

          </div>
        </div>
      </main>
    </div>
  );
}

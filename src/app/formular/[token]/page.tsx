import type { Metadata } from "next";
import { Brand } from "@/components/brand";
import { resolvePartyLink } from "@/lib/cases";
import { PartyForm } from "./party-form";
import { ExpiredScreen, InvalidScreen, RevokedScreen, SubmittedScreen } from "./screens";

export const metadata: Metadata = {
  title: "Údaje pro kupní smlouvu — Escro",
  robots: { index: false, follow: false },
};

export default async function PartyFormPage({ params }: PageProps<"/formular/[token]">) {
  const { token } = await params;
  const link = await resolvePartyLink(token);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pt-6 pb-16 sm:pt-10 sm:pb-20">
      {link.state === "active" ? (
        <PartyForm
          token={token}
          side={link.side}
          lawyerName={link.lawyerName}
          lawyerEmail={link.lawyerEmail}
          propertyType={link.propertyType}
          property={link.property}
          terms={link.terms}
          initialValues={{ email: link.email, ...link.draft }}
          hasDraft={link.draft !== null}
        />
      ) : (
        <>
          <Brand />
          {link.state === "submitted" && (
            <SubmittedScreen lawyerName={link.lawyerName} submittedAt={link.submittedAt} />
          )}
          {link.state === "expired" && <ExpiredScreen lawyerName={link.lawyerName} lawyerEmail={link.lawyerEmail} />}
          {link.state === "revoked" && <RevokedScreen lawyerName={link.lawyerName} lawyerEmail={link.lawyerEmail} />}
          {link.state === "invalid" && <InvalidScreen />}
        </>
      )}
    </main>
  );
}

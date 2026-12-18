import type { Metadata } from "next";
import { caseStudyMetadata } from "@/lib/site";
import { CaseStudyPage } from "@/components/case-study/case-study-page";
import { cyvoreNewEntry } from "@/content/case-studies/cyvore-new.entry";

const entry = cyvoreNewEntry;
const { study } = entry;

export const metadata: Metadata = caseStudyMetadata(study);

export default function CyvoreNewPage() {
  return <CaseStudyPage {...entry} />;
}

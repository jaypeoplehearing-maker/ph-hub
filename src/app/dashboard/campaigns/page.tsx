"use client";

import { useState } from "react";
import TopBar from "@/components/layout/TopBar";
import { Mail, Bell, MessageSquare, Plus, X } from "lucide-react";

type PlannedFeature = {
  icon: React.ReactNode;
  title: string;
  description: string;
  badge: string;
};

const PLANNED_FEATURES: PlannedFeature[] = [
  {
    icon: <Mail className="h-6 w-6" />,
    title: "Email Campaigns",
    description:
      "Send targeted emails to patient segments. Reach patients with older hearing aids, those due for a recall, or patients who have never converted — all from one place.",
    badge: "Coming soon",
  },
  {
    icon: <Bell className="h-6 w-6" />,
    title: "Recall Reminders",
    description:
      "Automated recall outreach that reaches patients when their recall date arrives. Reduce no-shows and keep your schedule full with timely, personalised reminders.",
    badge: "Coming soon",
  },
  {
    icon: <MessageSquare className="h-6 w-6" />,
    title: "Patient Follow-ups",
    description:
      "Post-appointment follow-up sequences that check in with patients after fittings, repairs, or initial consultations — building trust and driving return visits.",
    badge: "Coming soon",
  },
];

export default function CampaignsPage() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Campaign Builder" />

      <div className="flex-1 p-6 overflow-y-auto">
        {/* Page header */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-ph-slate mb-2">
            Campaign Builder
          </h2>
          <p className="text-slate-500 max-w-2xl leading-relaxed">
            Create and manage targeted outreach campaigns for your patient
            population. Campaigns use patient segments from the{" "}
            <span className="font-medium text-ph-slate">Segments page</span> to
            reach the right patients at the right time.
          </p>
        </div>

        {/* Create Campaign button */}
        <div className="mb-8">
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-ph-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-ph-blue/90 transition-colors shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Create Campaign
          </button>
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {PLANNED_FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-ph-blue/10 text-ph-blue">
                  {feature.icon}
                </div>
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-500">
                  {feature.badge}
                </span>
              </div>

              <h3 className="text-base font-semibold text-ph-slate mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>

        {/* Segment note */}
        <div className="mt-8 rounded-xl border border-blue-100 bg-blue-50 px-5 py-4">
          <p className="text-sm text-blue-700 font-medium mb-0.5">
            Campaigns use patient segments from the Segments page
          </p>
          <p className="text-sm text-blue-600">
            When Campaign Builder launches, you will be able to target any of
            the 8 patient segments — Older Hearing Aids, Tested Not Treated,
            Recall Due, and more — directly within a campaign workflow.
          </p>
        </div>
      </div>

      {/* Coming Soon Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setModalOpen(false)}
          />

          {/* Modal */}
          <div className="relative z-10 mx-4 w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-ph-blue/10 text-ph-blue mb-4">
              <Plus className="h-6 w-6" />
            </div>

            <h3 className="text-lg font-bold text-ph-slate mb-2">
              Campaign builder coming soon
            </h3>
            <p className="text-sm text-slate-500 leading-relaxed mb-5">
              We are building a full campaign workflow that connects directly to
              your patient segments. Email campaigns, recall reminders, and
              follow-up sequences are all planned for Phase 3.
            </p>

            <button
              onClick={() => setModalOpen(false)}
              className="w-full rounded-lg bg-ph-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-ph-blue/90 transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

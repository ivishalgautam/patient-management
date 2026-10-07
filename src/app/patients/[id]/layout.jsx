import ExaminationProvider from "@/providers/examination-provider";
import React from "react";

export default function DetailsLayout({ children, params: { id } }) {
  return <ExaminationProvider id={id}>{children}</ExaminationProvider>;
}

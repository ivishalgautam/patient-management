"use client";
import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import { endpoints } from "@/utils/endpoints";
import http from "@/utils/http";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarDays, IndianRupee, User } from "lucide-react";
import { Suspense, useContext } from "react";
import { MainContext } from "@/providers/auth-provider";
import { ClinicContext } from "@/providers/clinic-provider";
import { rupee } from "@/lib/intl";
import { cn } from "@/lib/utils";
import { DataTableSkeleton } from "@/components/ui/table/data-table-skeleton";
import Link from "next/link";
import moment from "moment";
import Table from "@/features/dashboard/components/list/table";
import DashboardHome from "@/features/dashboard/home/dashboard-home";

const getAdminReports = async () => {
  const { data } = await http().get(`${endpoints.reports.getAll}`);
  return data ?? {};
};

export default function Home() {
  const { clinic } = useContext(ClinicContext);
  const { user } = useContext(MainContext);
  const {
    data: adminReport = {},
    isLoading: isAdminReportLoading,
    isError: isAdminReportError,
    error: adminReportError,
  } = useQuery({
    queryKey: ["admin-reports"],
    queryFn: getAdminReports,
    enabled: !!(user?.role === "admin"),
  });

  const report = adminReport;
  const state = { isError: isAdminReportError, isLoading: isAdminReportLoading, error: adminReportError };

  if (user?.role !== "admin" && clinic?.id) {
    return (
      <PageContainer plain>
        <DashboardHome>
          {user?.role === "doctor" ? (
            <section className="dash-panel p-4 md:p-6">
              <Heading title="Patients" />
              <div className="mt-4">
                <Suspense fallback={<DataTableSkeleton columnCount={4} rowCount={10} />}>
                  <Table />
                </Suspense>
              </div>
            </section>
          ) : null}
        </DashboardHome>
      </PageContainer>
    );
  }

  return (
    <PageContainer plain pageTitle="Dashboard" pageDescription="Every clinic at a glance">
      {user?.role === "admin" ? <Reports data={report} {...state} /> : null}
    </PageContainer>
  );
}

function Reports({ data, isError, isLoading, error }) {
  const { user, isUserLoading } = useContext(MainContext);
  if (isLoading || isUserLoading) return <Skelotons length={5} />;
  if (isError) return error?.message ?? "Error fetching reports";

  return (
    <GridContainer>
      <Link
        href={`/appointments?page=1&limit=10&start_date=${moment().format("YYYY-MM-DD")}&end_date=${moment().format("YYYY-MM-DD")}`}
      >
        <Card
          count={data?.today_appointments}
          title={"Today Appointments"}
          icon={CalendarDays}
        />
      </Link>
      <Card
        count={data?.today_patients}
        title={"New Patients Today"}
        icon={User}
      />
      <Card
        count={data?.today_visited_patients}
        title={"Patients Visited Today"}
        icon={User}
      />
      <Card
        count={rupee.format(data?.today_collection)}
        title={"Today's Collection"}
        icon={IndianRupee}
      />
      <Card
        count={rupee.format(data?.total_collection)}
        title={"Total Collection"}
        icon={IndianRupee}
      />
    </GridContainer>
  );
}

function GridContainer({ children, className }) {
  return (
    <div
      className={cn(
        "grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4",
        className,
      )}
    >
      {children}
    </div>
  );
}

// Stat tile (BW Task dashboard cards): tinted icon, label, big number.
function Card(item) {
  const Icon = item.icon;
  return (
    <div className="bg-card hover:border-primary/40 flex items-center gap-4 rounded-2xl border p-4 shadow-xs transition-colors">
      <span className="bg-primary/10 text-primary flex size-12 shrink-0 items-center justify-center rounded-xl">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{item?.title}</p>
        <p className="mt-0.5 text-2xl font-semibold tabular-nums">{item?.count ?? 0}</p>
      </div>
    </div>
  );
}

function Skelotons({ length = 3 }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
      {Array.from({ length }).map((_, key) => (
        <Skeleton className={"h-20 rounded-2xl"} key={key} />
      ))}
    </div>
  );
}

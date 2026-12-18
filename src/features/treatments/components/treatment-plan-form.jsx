"use client";
import { Label } from "@radix-ui/react-label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import {
  Controller,
  FormProvider,
  useFieldArray,
  useForm,
} from "react-hook-form";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@/lib/toast";
import {
  createTreatmentPlan,
  fetchTreatmentPlan,
} from "@/services/treatment-service";
import { Textarea } from "@/components/ui/textarea";
import {
  treatmentPlanEditSchema,
  treatmentPlanSchema,
} from "@/schemas/treatment-plan";
import {
  paths,
  svgFill,
  svgSelectedFill,
  svgStroke,
} from "@/data/dental-chart";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import useFetchPatientTreatments from "@/hooks/use-fetch-patient-treatments";
import Spinner from "@/components/shared/spinner";
import { useContext, useEffect, useState } from "react";
import { ClinicContext } from "@/providers/clinic-provider";
import { Plus, Trash } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { DentalNotesTimeline } from "@/features/notes/components/dental-notes-timeline";
import { Badge } from "@/components/ui/badge";
import moment from "moment";
import CommandMenu from "@/components/command-menu";
import { diseases } from "@/data";
import DiseaseBadgeGrid from "@/features/examination/components/disease-badge-card";
import { cn } from "@/lib/utils";

export default function TreatmentPlanForm({
  type = "create",
  patientId,
  updateMutation,
  closeDialog,
  callback,
  id,
}) {
  const { clinic } = useContext(ClinicContext);
  const searchParams = useSearchParams();
  const [, rerender] = useState(false);
  const queryClient = useQueryClient();
  const form = useForm({
    resolver: zodResolver(
      type === "create" ? treatmentPlanSchema : treatmentPlanEditSchema,
    ),
    defaultValues: {
      patient_id: patientId,
      affected_tooths: [],
      radiographic_diagnosis: [],
      notes: [],
      total_cost: 0,
      price: 0,
      discount: 0,
    },
  });
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    control,
  } = form;
  const treatmentId = searchParams.get("tid");

  const { fields, append, remove } = useFieldArray({ control, name: "notes" });

  const {
    data: treatmentPlan,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryFn: () => fetchTreatmentPlan(id),
    enabled: !!id,
    queryKey: [`treatment-plan-${id}`],
  });

  const createMutation = useMutation({
    mutationFn: createTreatmentPlan,
    onSuccess: (data) => typeof callback === "function" && callback(),
    onError: (error) => toast.error(error?.message || "Error creating."),
    onSettled: () => {
      queryClient.invalidateQueries([`treatment-plans-${treatmentId}`]);
      closeDialog(false);
    },
  });

  const affectedTooth = watch("affected_tooths");
  const selectedDiagnosis = watch("radiographic_diagnosis");
  const handleSelectTeeth = (id) => {
    if (!id) return toast.warning("Please select a teeth.");
    const toothsToSet = affectedTooth.some((tooth) => tooth.tooth === id)
      ? affectedTooth.filter((item) => item.id !== id)
      : [...affectedTooth, { tooth: id, color: "" }];

    setValue("affected_tooths", toothsToSet);
  };
  const onSubmit = async (data) => {
    const payload = {
      patient_id: patientId,
      treatment_id: treatmentId,
      affected_tooths: data.affected_tooths,
      radiographic_diagnosis: data.radiographic_diagnosis,
      // total_cost is what's charged; the discount is kept alongside it.
      total_cost: Math.max(0, (Number(data.price) || 0) - (Number(data.discount) || 0)),
      discount: Number(data.discount) || 0,
      notes: data.notes,
    };
    if (payload.discount > (Number(data.price) || 0)) {
      form.setError("discount", { message: "Discount is more than the price." });
      return;
    }

    if (type === "edit") {
      updateMutation.mutate(payload);
    }
    if (type === "create") {
      createMutation.mutate(payload);
    }
  };

  useEffect(() => {
    if (treatmentPlan) {
      setValue("affected_tooths", treatmentPlan.affected_tooths);
      setValue("treatment_id", treatmentPlan.treatment_id);
      setValue("notes", treatmentPlan.notes);
      setValue("radiographic_diagnosis", treatmentPlan.radiographic_diagnosis);
      setValue("total_cost", treatmentPlan.total_cost);
      setValue("price", treatmentPlan.total_cost + (treatmentPlan.discount ?? 0));
      setValue("discount", treatmentPlan.discount ?? 0);
      rerender(true);
    }
  }, [treatmentPlan, setValue]);
  if (isError) return error?.message ?? "Error";

  return (
    <FormProvider {...form}>
      {type === "edit" && isLoading ? (
        <Spinner />
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="w-full">
          <ScrollArea className="h-[500px]">
            <div>
              <div className="grid w-full grid-cols-12 space-y-2">
                {/* Affected tooth */}
                <div className="col-span-4 mx-auto space-y-4">
                  <DiseaseBadgeGrid />
                  <div className="mx-auto w-56">
                    <svg
                      id="svg68"
                      version="1.1"
                      viewBox="0 0 450 750"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      {paths.map((item) => {
                        const currTooth = affectedTooth.find(
                          (tooth) => tooth.tooth == item.id,
                        );
                        const isSelected = !!currTooth;
                        return (
                          <path
                            key={item.id}
                            {...item.path}
                            strokeWidth="3"
                            stroke={svgStroke}
                            fill={
                              isSelected
                                ? currTooth.color
                                  ? currTooth.color
                                  : "#888"
                                : svgFill
                            }
                            onClick={() =>
                              type === "view"
                                ? null
                                : handleSelectTeeth(item.id)
                            }
                            className={cn(
                              "relative h-full w-full cursor-pointer transition-colors",
                              item.id,
                            )}
                          />
                        );
                      })}
                    </svg>
                    {errors.affected_tooths && (
                      <span className="text-sm text-red-500">
                        {errors.affected_tooths.message}
                      </span>
                    )}
                  </div>
                </div>

                <div className="bg-muted/50 col-span-8 space-y-4 !overflow-y-hidden rounded-lg border p-2">
                  <ScrollArea className="h-[425px] p-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-2">
                        {affectedTooth.map((tooth, ind) => (
                          <div key={ind}>
                            <Label className="text-sm">
                              Tooth No. {tooth.tooth}
                            </Label>
                            <Controller
                              control={control}
                              name={`affected_tooths.${ind}.color`}
                              render={({ field }) => (
                                <CommandMenu
                                  data={diseases}
                                  value={field.value}
                                  onChange={field.onChange}
                                  disabled={type === "view"}
                                  placeholder="Select disease"
                                  clearable={false}
                                />
                              )}
                            />
                            {errors?.affected_tooths?.[ind]?.color && (
                              <span className="text-sm text-red-500">
                                {errors?.affected_tooths?.[ind]?.color?.message}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Radiographic diagnosis */}
                      {type === "create" && (
                        <div>
                          <Label>Radiographic diagnosis</Label>
                          <div className="flex items-center justify-start gap-4">
                            {["OPG", "CBCT", "3D Scan", "IOPA"].map(
                              (item, id) => (
                                <div
                                  key={id}
                                  className="border-input has-[[data-state=checked]]:border-primary bg-card relative flex cursor-pointer items-center gap-2 rounded-lg border p-2 px-3 shadow-sm shadow-black/5"
                                >
                                  <div className="flex justify-between gap-2">
                                    <Checkbox
                                      id={`${id}-${item}`}
                                      value={item}
                                      className="order-1 after:absolute after:inset-0"
                                      onCheckedChange={(checked) => {
                                        if (checked) {
                                          setValue("radiographic_diagnosis", [
                                            ...selectedDiagnosis,
                                            item,
                                          ]);
                                        } else {
                                          setValue(
                                            "radiographic_diagnosis",
                                            selectedDiagnosis.filter(
                                              (ele) => ele !== item,
                                            ),
                                          );
                                        }
                                      }}
                                      checked={selectedDiagnosis.includes(item)}
                                    />
                                  </div>
                                  <Label htmlFor={`${id}-${item}`}>
                                    {item}
                                  </Label>
                                </div>
                              ),
                            )}
                          </div>
                          {errors.radiographic_diagnosis && (
                            <span className="text-sm text-red-500">
                              {errors.radiographic_diagnosis.message}
                            </span>
                          )}
                        </div>
                      )}

                      {/* price, discount and what's charged */}
                      <div className="grid grid-cols-3 items-start gap-3">
                        <div>
                          <Label>Price</Label>
                          <Input type="number" min={0} {...register("price", { valueAsNumber: true })} placeholder="0" disabled={type === "view"} />
                          {errors.price && <span className="text-sm text-red-500">{errors.price.message}</span>}
                        </div>
                        <div>
                          <Label>Discount (₹)</Label>
                          <Input type="number" min={0} {...register("discount", { valueAsNumber: true })} placeholder="0" disabled={type === "view"} />
                          {errors.discount && <span className="text-sm text-red-500">{errors.discount.message}</span>}
                        </div>
                        <div>
                          <Label>Charged</Label>
                          <p className="flex h-9 items-center text-base font-semibold tabular-nums">
                            ₹{Math.max(0, (Number(watch("price")) || 0) - (Number(watch("discount")) || 0)).toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>

                      {/* notes */}
                      {type === "view" ? (
                        <div className="space-y-4">
                          {watch("notes")?.map((note, ind) => (
                            <div
                              className="bg-card space-y-2 rounded-lg border p-4 text-sm"
                              key={ind}
                            >
                              <Badge>
                                {moment(note.date).format("DD MMM, YYYY")}
                              </Badge>
                              <div>{note.note}</div>
                            </div>
                          ))}
                          {/* <DentalNotesTimeline data={watch("notes") ?? []} /> */}
                        </div>
                      ) : (
                        <div>
                          <Label>Notes</Label>
                          <div className="space-y-2">
                            {fields.map((field, ind) => (
                              <div
                                key={ind}
                                className="flex items-start justify-start gap-2"
                              >
                                <div className="grow">
                                  <Textarea
                                    {...register(`notes.${ind}.note`)}
                                    placeholder="Enter notes"
                                    // className="h"
                                  />

                                  {errors?.notes?.[ind]?.note && (
                                    <span className="text-sm text-red-500">
                                      {errors?.notes?.[ind]?.note?.message}
                                    </span>
                                  )}
                                </div>

                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="icon"
                                  onClick={() => remove(ind)}
                                  className="size-7"
                                >
                                  <Trash size={15} />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {errors.notes && (
                        <div className="text-sm text-red-500">
                          {errors.notes.message}
                        </div>
                      )}
                      {type !== "view" && (
                        <Button
                          className="mt-4 h-6"
                          variant="outline"
                          type="button"
                          onClick={() =>
                            append({ note: "", date: new Date().toISOString() })
                          }
                        >
                          <Plus /> Add note
                        </Button>
                      )}
                    </div>
                  </ScrollArea>

                  {type !== "view" && (
                    <div className="text-end">
                      <Button className="" disabled={createMutation.isLoading}>
                        Submit
                        {createMutation.isLoading && (
                          <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white"></span>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </ScrollArea>
        </form>
      )}
    </FormProvider>
  );
}

import InvestigationForm from "@/features/treatments/components/investigation-form";
import PaymentForm from "@/features/treatments/components/payment-form";
import TreatmentForm from "@/features/treatments/components/treatment-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function CreateDialog({ isOpen, setIsOpen, treatmentId, patientId }) {
  return (
    <>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create treatment.</DialogTitle>
            <DialogDescription>You can create a treatment.</DialogDescription>
          </DialogHeader>
          <TreatmentForm
            patientId={patientId}
            closeDialog={setIsOpen}
            setIsOpen={setIsOpen}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

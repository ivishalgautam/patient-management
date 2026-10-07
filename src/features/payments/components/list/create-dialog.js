import InvestigationForm from "@/features/treatments/components/investigation-form";
import PaymentForm from "@/features/treatments/components/payment-form";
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
            <DialogTitle>Create payment.</DialogTitle>
            <DialogDescription>You can create a payment.</DialogDescription>
          </DialogHeader>
          <PaymentForm
            treatmentId={treatmentId}
            patientId={patientId}
            closeDialog={setIsOpen}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

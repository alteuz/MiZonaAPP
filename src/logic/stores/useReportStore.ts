import { create } from 'zustand';
import { databaseService } from '@/services';

interface ReportState {
  isLoading: boolean;
  error: string | null;
  success: boolean;

  createReport: (report: {
    title: string;
    incidentType: string;
    description?: string;
    photoUrl?: string;
    zoneId: string;
  }) => Promise<void>;
  resetStatus: () => void;
}

export const useReportStore = create<ReportState>((set) => {
  return {
    isLoading: false,
    error: null,
    success: false,

    createReport: async (reportData) => {
      set({ isLoading: true, error: null, success: false });
      try {
        await databaseService.createReport(reportData);
        set({ isLoading: false, success: true });
      } catch (error: any) {
        set({
          error: error.message || 'Error al enviar el reporte. Por favor intenta de nuevo.',
          isLoading: false,
          success: false,
        });
        throw error;
      }
    },

    resetStatus: () => set({ isLoading: false, error: null, success: false }),
  };
});
export default useReportStore;

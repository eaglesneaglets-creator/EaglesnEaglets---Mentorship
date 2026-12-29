import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import donationService from '../services/donation-service';

export const donationKeys = {
  all: ['donations'],
  campaigns: () => [...donationKeys.all, 'campaigns'],
  campaign: (id) => [...donationKeys.all, 'campaign', id],
  status: (donationId) => [...donationKeys.all, 'status', donationId],
  myDonations: () => [...donationKeys.all, 'my-donations'],
  adminDonations: (params) => [...donationKeys.all, 'admin-donations', params],
  adminStats: () => [...donationKeys.all, 'admin-stats'],
};

export function useCampaigns() {
  return useQuery({
    queryKey: donationKeys.campaigns(),
    queryFn: () => donationService.getCampaigns(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useInitiateDonation() {
  return useMutation({
    mutationFn: (data) => donationService.initiateDonation(data),
  });
}

export function useDonationStatus(donationId, { enabled = false } = {}) {
  return useQuery({
    queryKey: donationKeys.status(donationId),
    queryFn: () => donationService.getDonationStatus(donationId),
    enabled: enabled && !!donationId,
    refetchInterval: (query) => {
      const status = query.state.data?.data?.status;
      if (status === 'success' || status === 'failed') return false;
      return 3000; // poll every 3 seconds
    },
    staleTime: 0,
  });
}

export function useMyDonations({ enabled = true } = {}) {
  return useQuery({
    queryKey: donationKeys.myDonations(),
    queryFn: () => donationService.getMyDonations(),
    enabled,
    staleTime: 2 * 60 * 1000,
  });
}

export function useAdminDonationStats({ enabled = true } = {}) {
  return useQuery({
    queryKey: donationKeys.adminStats(),
    queryFn: () => donationService.getAdminStats(),
    enabled,
    staleTime: 60 * 1000,
    refetchInterval: 60 * 1000,
  });
}

export function useAdminDonations(params) {
  return useQuery({
    queryKey: donationKeys.adminDonations(params),
    queryFn: () => donationService.getAdminDonations(params),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
}

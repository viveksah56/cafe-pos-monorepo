export interface CreateLoyaltyProgramInput {
  name: string;
  earnPoints: number;
  earnPerAmountPaisa: number;
  redeemPoints: number;
  rewardAmountPaisa: number;
  enabled: boolean;
}

export interface LoyaltyEarnInput {
  customerSlug: string;
  billSlug: string;
  eligibleAmountPaisa: number;
}

export interface LoyaltyRedeemInput {
  customerSlug: string;
  billSlug: string;
  points: number;
}

import { AppState, Rating, ServiceResult } from '../types';
import { getEffectiveNowMs } from './bookingService';

export function executeSubmitRating(
  state: AppState,
  params: { bookingId: string; stars: number; comment: string }
): ServiceResult<{ nextState: AppState; rating: Rating; updatedAverage: number }> {
  const { bookingId, stars, comment } = params;

  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { success: false, error: 'Session booking not found.' };
  }

  if (booking.learnerId !== state.currentMemberId) {
    return {
      success: false,
      error: 'Only the learner of a session can submit a rating.',
    };
  }

  if (booking.status !== 'COMPLETED') {
    return {
      success: false,
      error: 'Only completed sessions can be rated.',
    };
  }

  const alreadyRated =
    Boolean(booking.ratingId) ||
    state.ratings.some((r) => r.bookingId === booking.id);
  if (alreadyRated) {
    return {
      success: false,
      error: 'You have already submitted a rating for this session.',
    };
  }

  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return {
      success: false,
      error: 'Please select a star rating between 1 and 5.',
    };
  }

  const nowIso = new Date(getEffectiveNowMs(state)).toISOString();
  const ratingId = `RAT-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const newRating: Rating = {
    id: ratingId,
    bookingId: booking.id,
    offerId: booking.offerId,
    learnerId: booking.learnerId,
    mentorId: booking.mentorId,
    stars,
    comment: comment.trim(),
    createdAt: nowIso,
  };

  const updatedRatings = [newRating, ...state.ratings];

  let updatedAverage = stars;
  const updatedOffers = state.offers.map((offer) => {
    if (offer.id !== booking.offerId) return offer;
    const offerRatings = updatedRatings.filter((r) => r.offerId === offer.id);
    const dynamicSum = offerRatings.reduce((sum, r) => sum + r.stars, 0);
    const totalCount = offer.baseRatingCount + offerRatings.length;
    const totalSum = offer.baseRatingSum + dynamicSum;
    const avg = totalCount > 0 ? Number((totalSum / totalCount).toFixed(1)) : 0;
    updatedAverage = avg;
    return {
      ...offer,
      averageRating: avg,
      ratingCount: totalCount,
    };
  });

  const nextState: AppState = {
    ...state,
    ratings: updatedRatings,
    offers: updatedOffers,
    bookings: state.bookings.map((b) =>
      b.id === booking.id ? { ...b, ratingId } : b
    ),
  };

  return {
    success: true,
    data: { nextState, rating: newRating, updatedAverage },
  };
}

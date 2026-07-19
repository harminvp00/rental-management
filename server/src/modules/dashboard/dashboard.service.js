import { prisma } from '../../config/database.js';

export const getAggregatedMetrics = async () => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  // 1. Active Rentals
  const activeRentalsCount = await prisma.rentalOrder.count({
    where: { status: { in: ['PICKED_UP', 'ACTIVE'] }, isDeleted: false }
  });

  // 2. Due Today
  const dueTodayCount = await prisma.rentalOrder.count({
    where: {
      status: { in: ['PICKED_UP', 'ACTIVE'] },
      endDate: { gte: startOfToday, lte: endOfToday },
      isDeleted: false
    }
  });

  // 3. Overdue Rentals
  const overdueCount = await prisma.rentalOrder.count({
    where: {
      status: { in: ['PICKED_UP', 'ACTIVE'] },
      endDate: { lt: now },
      isDeleted: false
    }
  });

  // 4. Total Revenue
  const revenueAggregation = await prisma.rentalOrder.aggregate({
    _sum: {
      subtotalAmount: true
    },
    where: {
      status: { notIn: ['CANCELLED', 'PENDING_PAYMENT'] },
      isDeleted: false
    }
  });
  const totalRevenue = Number(revenueAggregation._sum.subtotalAmount || 0);

  // 5. Held Deposits
  const depositsAggregation = await prisma.securityDeposit.aggregate({
    _sum: {
      amount: true
    },
    where: {
      status: 'HELD'
    }
  });
  const depositsHeld = Number(depositsAggregation._sum.amount || 0);

  // 6. Late Fees Collected
  const lateFeesAggregation = await prisma.penalty.aggregate({
    _sum: {
      amount: true
    },
    where: {
      penaltyType: 'LATE_FEE',
      status: { in: ['PAID', 'CHARGED'] }
    }
  });
  const lateFeesCollected = Number(lateFeesAggregation._sum.amount || 0);

  return {
    activeRentals: activeRentalsCount,
    rentalsDueToday: dueTodayCount,
    overdueRentals: overdueCount,
    rentalRevenue: totalRevenue,
    depositsHeld,
    lateFeesCollected
  };
};

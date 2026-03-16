import { RecurringVisitScheduleORM, RecurringVisitScheduleRecurrenceType, type RecurringVisitScheduleModel } from "@/sdk/database/orm/orm_recurring_visit_schedule";
import { PrisonVisitORM, PrisonVisitVisitStatus, type PrisonVisitModel } from "@/sdk/database/orm/orm_prison_visit";

/**
 * Utility to generate visits from recurring schedules
 */
export class VisitGenerator {
	/**
	 * Generate visits for a specific date range based on active recurring schedules
	 */
	static async generateVisitsForDateRange(startDate: Date, endDate: Date): Promise<number> {
		try {
			const scheduleORM = RecurringVisitScheduleORM.getInstance();
			const visitORM = PrisonVisitORM.getInstance();

			// Get all active schedules
			const allSchedules = await scheduleORM.getAllRecurringVisitSchedule();
			const activeSchedules = allSchedules.filter(s => s.is_active);

			let generatedCount = 0;

			for (const schedule of activeSchedules) {
				const visits = this.generateVisitsFromSchedule(schedule, startDate, endDate);

				if (visits.length > 0) {
					// Check if visits already exist to avoid duplicates
					const existingVisits = await visitORM.getAllPrisonVisit();

					const newVisits = visits.filter(newVisit => {
						return !existingVisits.some(existing =>
							existing.institution_id === newVisit.institution_id &&
							existing.visit_date === newVisit.visit_date &&
							existing.visit_time === newVisit.visit_time &&
							existing.prison_unit_name === newVisit.prison_unit_name
						);
					});

					if (newVisits.length > 0) {
						await visitORM.insertPrisonVisit(newVisits as PrisonVisitModel[]);
						generatedCount += newVisits.length;
					}
				}
			}

			return generatedCount;
		} catch (error) {
			console.error("Error generating visits:", error);
			throw error;
		}
	}

	/**
	 * Generate visit dates from a recurring schedule
	 */
	private static generateVisitsFromSchedule(
		schedule: RecurringVisitScheduleModel,
		startDate: Date,
		endDate: Date
	): Partial<PrisonVisitModel>[] {
		const visits: Partial<PrisonVisitModel>[] = [];
		const scheduleStart = new Date(schedule.start_date);
		const scheduleEnd = schedule.end_date ? new Date(schedule.end_date) : null;

		// Determine the effective start and end dates
		const effectiveStart = startDate > scheduleStart ? startDate : scheduleStart;
		const effectiveEnd = scheduleEnd && scheduleEnd < endDate ? scheduleEnd : endDate;

		if (effectiveStart > effectiveEnd) {
			return visits;
		}

		const currentDate = new Date(effectiveStart);

		while (currentDate <= effectiveEnd) {
			let shouldGenerateVisit = false;

			switch (schedule.recurrence_type) {
				case RecurringVisitScheduleRecurrenceType.Weekly:
					if (schedule.day_of_week !== null && currentDate.getDay() === schedule.day_of_week) {
						shouldGenerateVisit = true;
					}
					break;

				case RecurringVisitScheduleRecurrenceType.Monthly:
					if (schedule.day_of_month !== null && currentDate.getDate() === schedule.day_of_month) {
						shouldGenerateVisit = true;
					}
					break;

				case RecurringVisitScheduleRecurrenceType.Yearly:
					if (
						schedule.day_of_month !== null &&
						schedule.month !== null &&
						currentDate.getDate() === schedule.day_of_month &&
						currentDate.getMonth() + 1 === schedule.month
					) {
						shouldGenerateVisit = true;
					}
					break;
			}

			if (shouldGenerateVisit && currentDate >= scheduleStart) {
				visits.push({
					prison_unit_name: schedule.prison_unit_name,
					visit_date: this.formatDate(currentDate),
					visit_time: schedule.visit_time,
					institution_id: schedule.institution_id,
					visit_status: PrisonVisitVisitStatus.Scheduled,
					observations: `Gerada automaticamente do cronograma: ${schedule.schedule_name}`,
					created_by_user: schedule.created_by_user,
				});
			}

			// Move to next day
			currentDate.setDate(currentDate.getDate() + 1);
		}

		return visits;
	}

	/**
	 * Format date to YYYY-MM-DD
	 */
	private static formatDate(date: Date): string {
		const year = date.getFullYear();
		const month = String(date.getMonth() + 1).padStart(2, "0");
		const day = String(date.getDate()).padStart(2, "0");
		return `${year}-${month}-${day}`;
	}

	/**
	 * Generate visits for the next month from all active schedules
	 */
	static async generateNextMonthVisits(): Promise<number> {
		const today = new Date();
		const nextMonth = new Date(today);
		nextMonth.setMonth(nextMonth.getMonth() + 1);
		nextMonth.setDate(1); // Start of next month

		const endOfNextMonth = new Date(nextMonth);
		endOfNextMonth.setMonth(endOfNextMonth.getMonth() + 1);
		endOfNextMonth.setDate(0); // Last day of next month

		return this.generateVisitsForDateRange(nextMonth, endOfNextMonth);
	}

	/**
	 * Generate visits for the next week
	 */
	static async generateNextWeekVisits(): Promise<number> {
		const today = new Date();
		const nextWeek = new Date(today);
		nextWeek.setDate(nextWeek.getDate() + 7);

		return this.generateVisitsForDateRange(today, nextWeek);
	}
}

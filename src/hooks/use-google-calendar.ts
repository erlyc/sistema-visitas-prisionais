import { useState, useCallback } from "react";
import { callMCPTool, type MCPToolResponse } from "@/sdk/core/mcp-client";

const MCP_ID = "6874a16d565d2b53f95cd043" as const;

// ─── Helper ────────────────────────────────────────────────────────────────
function parseMCPResponse<T>(response: MCPToolResponse): T {
	const text = response.content?.[0]?.text;
	if (!text) throw new Error("Empty MCP response");
	return JSON.parse(text) as T;
}

// ─── Input Types ───────────────────────────────────────────────────────────

export interface CreateEventInput {
	start_datetime: string;
	calendar_id?: string;
	summary?: string;
	description?: string;
	location?: string;
	attendees?: string[];
	event_duration_hour?: number;
	event_duration_minutes?: number;
	timezone?: string;
	recurrence?: string[];
	create_meeting_room?: boolean;
	visibility?: "default" | "public" | "private" | "confidential";
	transparency?: "opaque" | "transparent";
	eventType?: "birthday" | "default" | "focusTime" | "outOfOffice" | "workingLocation";
	send_updates?: boolean;
	guests_can_modify?: boolean;
	guestsCanInviteOthers?: boolean;
	guestsCanSeeOtherGuests?: boolean;
	exclude_organizer?: boolean;
}

export interface UpdateEventInput {
	start_datetime: string;
	event_id: string;
	calendar_id?: string;
	summary?: string;
	description?: string;
	location?: string;
	attendees?: string[];
	event_duration_hour?: number;
	event_duration_minutes?: number;
	timezone?: string;
	recurrence?: string[];
	create_meeting_room?: boolean;
	visibility?: "default" | "public" | "private" | "confidential";
	transparency?: "opaque" | "transparent";
	eventType?: "birthday" | "default" | "focusTime" | "outOfOffice" | "workingLocation";
	send_updates?: boolean;
	guests_can_modify?: boolean;
	guestsCanInviteOthers?: boolean;
	guestsCanSeeOtherGuests?: boolean;
}

export interface PatchEventInput {
	calendar_id: string;
	event_id: string;
	summary?: string;
	description?: string;
	location?: string;
	start_time?: string;
	end_time?: string;
	timezone?: string;
	attendees?: string[];
	send_updates?: string;
	rsvp_response?: string;
	conference_data_version?: number;
	max_attendees?: number;
	supports_attachments?: boolean;
}

export interface DeleteEventInput {
	event_id: string;
	calendar_id?: string;
}

export interface FindEventInput {
	calendar_id?: string;
	query?: string;
	timeMin?: string;
	timeMax?: string;
	max_results?: number;
	single_events?: boolean;
	order_by?: "startTime" | "updated";
	show_deleted?: boolean;
	event_types?: Array<"birthday" | "default" | "focusTime" | "outOfOffice" | "workingLocation">;
	page_token?: string;
	updated_min?: string;
}

export interface EventsListInput {
	calendarId: string;
	timeMin?: string;
	timeMax?: string;
	maxResults?: number;
	singleEvents?: boolean;
	orderBy?: string;
	q?: string;
	showDeleted?: boolean;
	pageToken?: string;
	timeZone?: string;
}

export interface QuickAddInput {
	text: string;
	calendar_id?: string;
	send_updates?: "all" | "externalOnly" | "none";
}

export interface ListCalendarsInput {
	max_results?: number;
	min_access_role?: string;
	show_deleted?: boolean;
	show_hidden?: boolean;
	page_token?: string;
	sync_token?: string;
}

export interface GetCalendarInput {
	calendar_id?: string;
}

export interface GetCurrentDateTimeInput {
	timezone?: number;
}

export interface FindFreeSlotsInput {
	time_min?: string;
	time_max?: string;
	timezone?: string;
	items?: string[];
	calendar_expansion_max?: number;
	group_expansion_max?: number;
}

export interface EventsMoveInput {
	calendar_id: string;
	event_id: string;
	destination: string;
	send_updates?: string;
}

export interface RemoveAttendeeInput {
	event_id: string;
	attendee_email: string;
	calendar_id?: string;
}

// ─── Output Types ──────────────────────────────────────────────────────────

export interface MCPActionResponse<T = Record<string, unknown>> {
	data: T;
	error?: string | null;
	successful: boolean;
}

// ─── Hook ──────────────────────────────────────────────────────────────────

export function useGoogleCalendar() {
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const execute = useCallback(async <TInput, TOutput>(
		toolName: string,
		input: TInput,
	): Promise<TOutput | null> => {
		setLoading(true);
		setError(null);
		try {
			const raw = await callMCPTool<MCPToolResponse, TInput>(
				MCP_ID,
				toolName,
				input,
			);
			const parsed = parseMCPResponse<TOutput>(raw);
			return parsed;
		} catch (err) {
			const message = err instanceof Error ? err.message : "Erro desconhecido";
			setError(message);
			return null;
		} finally {
			setLoading(false);
		}
	}, []);

	// ── Calendar Operations ─────────────────────────────────────────────

	const listCalendars = useCallback(
		(input: ListCalendarsInput = {}) =>
			execute<ListCalendarsInput, MCPActionResponse>("GOOGLECALENDAR_LIST_CALENDARS", input),
		[execute],
	);

	const getCalendar = useCallback(
		(input: GetCalendarInput = {}) =>
			execute<GetCalendarInput, MCPActionResponse>("GOOGLECALENDAR_GET_CALENDAR", input),
		[execute],
	);

	const getCurrentDateTime = useCallback(
		(input: GetCurrentDateTimeInput = {}) =>
			execute<GetCurrentDateTimeInput, MCPActionResponse<{ current_datetime: string; yyyymmdd_datetime: string }>>(
				"GOOGLECALENDAR_GET_CURRENT_DATE_TIME",
				input,
			),
		[execute],
	);

	// ── Event Operations ────────────────────────────────────────────────

	const createEvent = useCallback(
		(input: CreateEventInput) =>
			execute<CreateEventInput, MCPActionResponse>("GOOGLECALENDAR_CREATE_EVENT", input),
		[execute],
	);

	const updateEvent = useCallback(
		(input: UpdateEventInput) =>
			execute<UpdateEventInput, MCPActionResponse>("GOOGLECALENDAR_UPDATE_EVENT", input),
		[execute],
	);

	const patchEvent = useCallback(
		(input: PatchEventInput) =>
			execute<PatchEventInput, MCPActionResponse>("GOOGLECALENDAR_PATCH_EVENT", input),
		[execute],
	);

	const deleteEvent = useCallback(
		(input: DeleteEventInput) =>
			execute<DeleteEventInput, MCPActionResponse>("GOOGLECALENDAR_DELETE_EVENT", input),
		[execute],
	);

	const findEvent = useCallback(
		(input: FindEventInput = {}) =>
			execute<FindEventInput, MCPActionResponse>("GOOGLECALENDAR_FIND_EVENT", input),
		[execute],
	);

	const listEvents = useCallback(
		(input: EventsListInput) =>
			execute<EventsListInput, MCPActionResponse>("GOOGLECALENDAR_EVENTS_LIST", input),
		[execute],
	);

	const quickAdd = useCallback(
		(input: QuickAddInput) =>
			execute<QuickAddInput, MCPActionResponse>("GOOGLECALENDAR_QUICK_ADD", input),
		[execute],
	);

	const moveEvent = useCallback(
		(input: EventsMoveInput) =>
			execute<EventsMoveInput, MCPActionResponse>("GOOGLECALENDAR_EVENTS_MOVE", input),
		[execute],
	);

	const removeAttendee = useCallback(
		(input: RemoveAttendeeInput) =>
			execute<RemoveAttendeeInput, MCPActionResponse>("GOOGLECALENDAR_REMOVE_ATTENDEE", input),
		[execute],
	);

	// ── Free/Busy ───────────────────────────────────────────────────────

	const findFreeSlots = useCallback(
		(input: FindFreeSlotsInput = {}) =>
			execute<FindFreeSlotsInput, MCPActionResponse>("GOOGLECALENDAR_FIND_FREE_SLOTS", input),
		[execute],
	);

	return {
		loading,
		error,
		// Calendar
		listCalendars,
		getCalendar,
		getCurrentDateTime,
		// Events
		createEvent,
		updateEvent,
		patchEvent,
		deleteEvent,
		findEvent,
		listEvents,
		quickAdd,
		moveEvent,
		removeAttendee,
		// Free/Busy
		findFreeSlots,
	};
}

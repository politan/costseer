export interface ApiError {
    code: string;
    message: string;
    details?: Record<string, unknown>;
}

export interface ApiErrorResponse {
    error: ApiError;
}

export class HttpError extends Error {
    constructor(
        public statusCode: number,
        public code: string,
        message: string,
        public details?: Record<string, unknown>
    ) {
        super(message);
        this.name = "HttpError";
    }
}

export function createErrorResponse(
    statusCode: number,
    code: string,
    message: string,
    details?: Record<string, unknown>
): Response {
    const body: ApiErrorResponse = {
        error: {
            code,
            message,
            details,
        },
    };

    return new Response(JSON.stringify(body), {
        status: statusCode,
        headers: {
            "Content-Type": "application/json",
        },
    });
}

export function handleApiError(error: unknown): Response {
    if (error instanceof HttpError) {
        return createErrorResponse(
            error.statusCode,
            error.code,
            error.message,
            error.details
        );
    }

    // Handle Zod validation errors
    if (error && typeof error === "object" && "issues" in error) {
        const zodError = error as { issues: Array<{ path: string[]; message: string }> };
        const details = zodError.issues.reduce(
            (acc, issue) => {
                const field = issue.path.join(".");
                acc[field] = issue.message;
                return acc;
            },
            {} as Record<string, string>
        );

        return createErrorResponse(400, "validation_error", "Validation failed", details);
    }

    // Handle generic errors
    console.error("Unexpected API error:", error);
    return createErrorResponse(500, "internal_error", "An unexpected error occurred");
}

export function successResponse<T>(
    data: T,
    statusCode: number = 200,
    additionalHeaders?: Record<string, string>
): Response {
    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...additionalHeaders,
    };

    return new Response(JSON.stringify(data), {
        status: statusCode,
        headers,
    });
}

export function noContentResponse(): Response {
    return new Response(null, {
        status: 204,
    });
}

export function unauthorizedResponse(message: string = "Unauthorized"): Response {
    return createErrorResponse(401, "unauthorized", message);
}

export function forbiddenResponse(message: string = "Forbidden"): Response {
    return createErrorResponse(403, "forbidden", message);
}

export function notFoundResponse(message: string = "Resource not found"): Response {
    return createErrorResponse(404, "not_found", message);
}

export function badRequestResponse(
    message: string,
    details?: Record<string, unknown>
): Response {
    return createErrorResponse(400, "bad_request", message, details);
}

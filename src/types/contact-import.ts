export interface ContactImportRequest {
	source: string;
	data: Record<string, unknown>[];
}

export interface ContactImportResponse {
	jobId: number;
}

export interface ImportJobPayload {
  jobId: number;
  fileName: string;
}

export interface SupabaseUploadResponse {
  id: string;
  path: string;

}
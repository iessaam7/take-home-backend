import supabase from '../config/supabase';
import { IContact } from '../model/contact';
import { retryWithExponentialBackoff } from '../utils/retry-with-exponential-backoff';
import { CONFIG } from '@/config/config';
import { logger } from '@/config/logger'; 
import { fileUploadCounter, fileUploadDuration } from '../config/prometheus';

export class FileUploadService {
  async uploadContactsToStorage(jobId: number, contacts: IContact[]): Promise<string> {
    if (!contacts?.length) {
      const errorMessage = 'Invalid contacts data: must be a non-empty array';
      logger.error(errorMessage + jobId);
      throw new Error(errorMessage);
    }

    const fileName = `import-${jobId}.json`;
    const taskDuration = fileUploadDuration.startTimer();

    try {
      fileUploadCounter.inc({ status: 'attempted', jobId: jobId });
      const uploadedFileName = await retryWithExponentialBackoff(() => this.uploadFileToStorage(fileName, contacts));

      logger.info(`File uploaded successfully for jobId: ${jobId}`);
      fileUploadCounter.inc({ status: 'success', jobId: jobId});
      taskDuration({ status: 'success' });
      return uploadedFileName; 
    } catch (error) {
      logger.error('Error in uploadContactsToStorage of jobId: ' + jobId);
      fileUploadCounter.inc({ status: 'failed', jobId: jobId}); 
      taskDuration({ status: 'failed' });
      throw new Error(`Failed to upload file for jobId ${jobId}: ${(error instanceof Error ? error.message : 'Unknown error')}`);
    }
  }

  private async uploadFileToStorage(fileName: string, contacts: IContact[]): Promise<string> {
    console.log(CONFIG.STORAGE_BUCKET);
    const { error } = await supabase.storage
      .from(CONFIG.STORAGE_BUCKET)
      .upload(fileName, JSON.stringify(contacts), { contentType: 'application/json' });

    if (error) {
      logger.error('Upload failed: ' + fileName);
      throw new Error(`Upload failed: ${error.message}`);
    }

    return fileName;
  }
}

export const fileUploadService = new FileUploadService();

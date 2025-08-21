import { fileUploadService } from '../services/file-upload-service';
import { jobService } from '../services/job-service';
import { IContact } from '../model/contact';
import { timeoutPromise } from '../utils/timeout-with-promise';
import { logger } from '@/config/logger'; 
import { workerTaskCounter, workerTaskDuration } from '../config/prometheus';
import { CONFIG } from '@/config/config';

const { DEFAULT_TIMEOUT } = CONFIG;


export class UploadService {

  async uploadContactsToStorage(contacts: IContact[]): Promise<{ jobId: number }> {
    const taskDuration = workerTaskDuration.startTimer();
    const jobId = Date.now();
    try {
      if (!contacts?.length) {
        const errorMessage = 'Invalid contacts data: must be a non-empty array';
        logger.error(errorMessage);
        throw new Error(errorMessage);
      }

      const fileName = `import-${jobId}.json`;

      const response = { jobId };

      logger.info(`Starting file upload and job creation for jobId: ${jobId}`);

      this.startFileUploadAndJobCreation(jobId, fileName, contacts);

      taskDuration({ task: 'uploadContactsToStorage', jobId: jobId });
      workerTaskCounter.inc({ task: 'uploadContactsToStorage', jobId: jobId });

      return response;
    } catch (error) {
      logger.error('Error during file upload contacts to storage of jobId: ' + jobId);
      taskDuration({ task: 'uploadContactsToStorageFailed'});
      workerTaskCounter.inc({ task: 'uploadContactsToStorageFailed', jobId: jobId });
      throw new Error('Invalid contacts data: must be a non-empty array of jobId: ' + jobId);
    }
  }

  private async startFileUploadAndJobCreation(jobId: number, fileName: string, contacts: IContact[]): Promise<void> {
    try {
      const uploadResult = await Promise.race([fileUploadService.uploadContactsToStorage(jobId, contacts), timeoutPromise(DEFAULT_TIMEOUT)]);

      if (!uploadResult) {
        const errorMessage = `File upload failed. Job creation will not proceed of jobId: ${jobId}`;
        logger.error(errorMessage);
        throw new Error(errorMessage);
      }

      await jobService.addJobToQueue(jobId, fileName);

      logger.info(`Job created successfully for jobId: ${jobId}`);
    } catch (error) {
      logger.error('Error during file upload or job creation of jobId:' + jobId);
    }
  }
}

export const uploadService = new UploadService();

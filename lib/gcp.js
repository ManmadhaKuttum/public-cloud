import { Storage } from "@google-cloud/storage";
import { Logging } from "@google-cloud/logging";

function gcpOptions() {
  if (process.env.GCP_SERVICE_ACCOUNT_BASE64) {
    const credentials = JSON.parse(
      Buffer.from(process.env.GCP_SERVICE_ACCOUNT_BASE64, "base64").toString()
    );
    return { projectId: process.env.GCP_PROJECT_ID, credentials };
  }
  return {
    projectId: process.env.GCP_PROJECT_ID,
    keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
  };
}

export async function uploadToGCS(buffer, filename, contentType) {
  try {
    const storage = new Storage(gcpOptions());
    const bucket  = storage.bucket(process.env.GCP_BUCKET_NAME);
    const blob    = bucket.file(`products/${Date.now()}-${filename}`);
    await blob.save(buffer, { contentType, resumable: false });
    // await blob.makePublic();
    // return blob.publicUrl();
    // public access handled at bucket level via IAM
    return `https://storage.googleapis.com/${process.env.GCP_BUCKET_NAME}/${blob.name}`;
  } catch (e) {
    console.error("GCS upload failed:", e.message);
    return null;
  }
}

export async function logEvent(severity, message, data = {}) {
  console.log(`[${severity}] ${message}`, data);
  try {
    const logging = new Logging(gcpOptions());
    const log     = logging.log("product-catalogue");
    const entry   = log.entry({ severity, resource: { type: "global" } }, { message, ...data });
    await log.write(entry);
  } catch (_) {}
}

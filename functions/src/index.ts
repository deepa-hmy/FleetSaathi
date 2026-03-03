// "use strict";
// import functions = require("firebase-functions");
// import admin = require("firebase-admin");
// import csvWriter = require("csv-write-stream");
// import os = require("os");
// import path = require("path");
// import fs = require("fs");
// // import { PubSub } from "@google-cloud/pubsub";
// // const pubsub = new PubSub({
// //     apiEndpoint: "localhost:8090"
// // Change it to your PubSub emulator address and port
// //   });

// // Start writing functions
// // https://firebase.google.com/docs/functions/typescript

// import {
//   onDocumentWritten,
//   Change,
//   FirestoreEvent,
// } from "firebase-functions/v2/firestore";

// export const activityLogger = onDocumentWritten(
//   "{collectionId}/{docId}",
//   (event: FirestoreEvent) => {
//     // Get an object with the current document values.
//     // If the document does not exist, it was deleted
//     const newValues = event.data.after.data();

//     // Get an object with the previous document values
//     const previousValues = event.data.before.data();

//     // perform more operations ...
//     const collId = event.params.collectionId;
//     const docId = event.params.docId;
//   }
// );

// admin.initializeApp(functions.config().firebase);

// // setInterval(() => {
// //     const TOPIC = "export-users";
// //     console.log(`Trigger sheduled function via PubSub topic: ${TOPIC}`);
// //     pubsub.topic(TOPIC).publishJSON({
// //       foo: "bar",
// //     }, { attr1: "value1" });
// //   }, 1 * 60 * 1000); // every 5 minutes

// // export  const pubsubWriter =
// //   functions.https.onRequest(async (req:any, res:any) => {
// //     console.log("Pubsub Emulator:", process.env.PUBSUB_EMULATOR_HOST);

// //     const msg = await pubsub.topic("export-users").publishJSON({
// //         foo: "bar",
// //         date: new Date()
// //     }, { attr1: "value" });

// //     res.json({
// //         published: msg
// //     })
// // });

// export const generateCSV = functions.pubsub
//   .topic("export-users")
//   .onPublish((message: any) => {
//     const collectionRef = admin.firestore().collection("users");
//     const writer = csvWriter();
//     const tempFilePath = path.join(os.tmpdir(), "export.csv");
//     const bucket = admin.storage().bucket();
//     // const options = { dateStyle: "short", timeStyle: "short"};
//     // let today = new Date();
//     const file = bucket.file("export-users.csv");

//     writer.pipe(fs.createWriteStream(tempFilePath));

//     return collectionRef
//       .get()
//       .then((querySnapshot: any) => {
//         querySnapshot.forEach((doc: any) => {
//           writer.write(doc.data());
//         });
//         writer.end();

//         fs.createReadStream(tempFilePath)
//           .pipe(file.createWriteStream({resumable: false}))
//           .on("error", (err: Error) => {
//             console.error(err);
//             console.log("Error exporting collection to CSV file");
//           })
//           .on("finish", () => {
//             console.log("Collection exported to CSV file");
//           });
//       })
//       .catch((error: Error) => {
//         console.error(error);
//         console.log("Error exporting collection to CSV file");
//       });
//   });

import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import * as path from "path";
import { config } from "dotenv";

// Load .env from functions/ so HF_API_KEY works locally (production uses Firebase config)
config({ path: path.resolve(__dirname, "../.env") });

// Initialize Firebase Admin SDK
admin.initializeApp();

// Define the cloud function
export const createAccount = functions.https.onRequest(async (req, res) => {
  // Extract user data from the request
  const {username, email} = req.body;

  try {
    // Create user account in Firebase Authentication
    const userRecord = await admin.auth().createUser({
      displayName: username,
      email: email,
      // Change to true if email verification is not required
      emailVerified: false,
      // Change to true if you want to disable the account
      disabled: false,
    });

    // Additional logic to perform upon account creation
    // For example, you can save user data to Firestore or perform other tasks

    // Send a success response
    res.status(200)
      .json({message: "Account created successfully", user: userRecord});
  } catch (error) {
    // If an error occurs, send an error response
    res.status(500).json({error: "Failed to create account", message: error});
  }
});


import nodemailer from "nodemailer";

// Configure the email transporter
const transporter = nodemailer.createTransport({
  host: "smtp.zoho.in",
  port: 465, // Use 587 if you want to use TLS
  secure: true, // Use true for 465, false for other ports
  auth: {
    user: "info@fleetsaathi.com",
    pass: "Rose@112",
  },
});

// Define the request body interface
interface Request {
  body: {
    to: string;
    subject: string;
    text: string;
    html: string;
    attachments: Attachment[];
  };
}

// Define the attachment interface
interface Attachment {
  filename: string;
  content: string; // Base64 encoded string
}

// Modify your function to use these interfaces
export const sendEmail = async (req: Request, res: functions.Response) => {
  const {to, subject, text, html, attachments} = req.body;

  try {
    const mailOptions = {
      from: "info@fleetsaathi.com", // Sender address
      to: to, // List of receivers
      subject: subject, // Subject line
      text: text, // Plain text body
      html: html, // HTML body (optional)
      attachments: attachments, // Attachments
    };

    const info = await transporter.sendMail(mailOptions);
    res.status(200).send(`Email sent: ${info.messageId}`);
  } catch (error) {
    console.error("Error sending email:", error);
    res.status(500).send("Failed to send email");
  }
};

// FleetSaathi AI chatbot: model lives on Hugging Face (huggingface.co/viditshah36/FleetSaathi).
// This function is a proxy only: it calls the Hugging Face Inference API with your HF token
// so the browser never sends the key and CORS is avoided. No model runs on Firebase.
import * as https from "https";

const HF_MODEL = "viditshah36/FleetSaathi";
const HF_HOST = "router.huggingface.co";
const HF_PATH = `/models/${HF_MODEL}`;

/** Call Hugging Face Inference API (router): POST https://router.huggingface.co/models/viditshah36/FleetSaathi */
function hfRequest(token: string, body: object): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const req = https.request(
      {
        hostname: HF_HOST,
        path: HF_PATH,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "Content-Length": Buffer.byteLength(payload),
        },
      },
      (res) => {
        let data = "";
        res.on("data", (chunk) => { data += chunk; });
        res.on("end", () => {
          try {
            const parsed = data ? JSON.parse(data) : null;
            if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
              resolve(parsed);
            } else {
              reject({ status: res.statusCode, body: parsed });
            }
          } catch {
            reject({ status: res.statusCode, body: data });
          }
        });
      }
    );
    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

/** Shared logic: call HF and return { result } or throw { code, message } */
async function runAiChat(message: string): Promise<{ result: unknown }> {
  if (typeof message !== "string" || !message.trim()) {
    throw { code: "invalid-argument", message: "message is required" };
  }

  const token = process.env.HF_API_KEY || functions.config().hf?.apikey;
  const hasToken = Boolean(token);
  functions.logger.info("aiChat: message length=" + message.trim().length + ", token present=" + hasToken + ", url=https://" + HF_HOST + HF_PATH);

  if (!token) {
    functions.logger.error("aiChat: HF_API_KEY or functions.config().hf.apikey not set");
    throw { code: "failed-precondition", message: "AI chat is not configured (missing Hugging Face API key)" };
  }

  try {
    const result = await hfRequest(token, { inputs: message.trim() });
    const resultObj = result as Record<string, unknown> | null;
    if (resultObj && typeof resultObj.error === "string") {
      functions.logger.warn("aiChat: HF returned 200 with error payload", { error: resultObj.error });
      throw { code: "unavailable", message: resultObj.error || "Model returned an error. Try again in a few seconds." };
    }
    functions.logger.info("aiChat: HF response received", { resultType: typeof result, isArray: Array.isArray(result) });
    return { result };
  } catch (e: unknown) {
    const err = e as { status?: number; body?: { error?: string; estimated_time?: number }; message?: string };
    functions.logger.error("aiChat: HF request failed", { status: err?.status, body: err?.body, message: err?.message });

    if (err?.status === 503) {
      const time = err?.body?.estimated_time;
      throw { code: "unavailable", message: time ? `Model is loading. Try again in ${Math.ceil(time)}s.` : "Model is loading. Try again in a few seconds." };
    }
    if (err?.status === 401 || err?.status === 403) {
      throw { code: "permission-denied", message: "Invalid or missing Hugging Face API key." };
    }
    if (err?.status === 404) {
      throw { code: "not-found", message: "Model not found. Check that viditshah36/FleetSaathi exists on Hugging Face." };
    }
    if (e && typeof e === "object" && "code" in e && "message" in e) throw e;
    const detail = err?.body?.error || (typeof err?.body === "string" ? err.body : "") || err?.message || "";
    const userMessage = detail
      ? `AI service error: ${detail}. Try again later.`
      : "Could not reach the AI service. Check your connection and try again.";
    throw { code: "internal", message: userMessage };
  }
}

export const aiChat = functions.https.onCall(async (data, context) => {
  const message = data?.message;
  try {
    return await runAiChat(message);
  } catch (e: unknown) {
    const err = e as { code?: string; message?: string };
    throw new functions.https.HttpsError(
      (err?.code as functions.https.FunctionsErrorCode) || "internal",
      err?.message || "AI service error"
    );
  }
});

/** Set CORS headers on response (use setHeader so Cloud Functions sends them). */
function setCorsHeaders(
  req: { headers?: { origin?: string } },
  res: { setHeader: (name: string, value: string | number) => void }
): void {
  const origin = req.headers?.origin || "*";
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS, GET");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Max-Age", "86400");
}

export const aiChatHttp = functions.https.onRequest((req, res) => {
  setCorsHeaders(req, res);

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  if (req.method === "GET") {
    res.status(200).json({ ok: true, message: "Use POST with body { message: \"your question\" }" });
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  let body: { message?: string } = {};
  try {
    body = typeof req.body === "object" && req.body ? req.body : {};
  } catch {
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    res.status(400).json({ error: "message is required" });
    return;
  }

  runAiChat(message)
    .then((data) => {
      res.status(200).json(data);
    })
    .catch((e: unknown) => {
      const err = e as { code?: string; message?: string };
      const code = err?.code || "internal";
      const msg = err?.message || "AI service error";
      const status = code === "invalid-argument" ? 400 : code === "failed-precondition" || code === "permission-denied" || code === "not-found" ? 403 : code === "unavailable" ? 503 : 500;
      res.status(status).json({ error: msg, code });
    });
});

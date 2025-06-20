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

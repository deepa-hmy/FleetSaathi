import { Inject, Injectable } from '@angular/core';
import {
  Auth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  RecaptchaVerifier,
  PhoneAuthProvider,
  ApplicationVerifier,
  updatePhoneNumber,
  PhoneAuthCredential,
  signInWithCredential,
  linkWithCredential,
  signInWithPopup,
  FacebookAuthProvider,
  GoogleAuthProvider,
  connectAuthEmulator,
  signOut,
  signInAnonymously,
  fetchSignInMethodsForEmail,
  EmailAuthCredential,
  EmailAuthProvider,
  updateEmail,
  linkWithPhoneNumber,
  updateProfile,
} from '@angular/fire/auth';
import { User } from '@angular/fire/auth';
import { FirebaseError, uuidv4 } from '@firebase/util';
import { BehaviorSubject } from 'rxjs';
import { UserAccount } from '../interfaces/userAccount';
import { ToasterService } from './toaster.service';
import { environment } from 'src_old/environments/environment';
import {
  connectFirestoreEmulator,
  doc,
  Firestore,
  getDoc,
  setDoc,
} from '@angular/fire/firestore';
import { getStorage, ref, getDownloadURL } from 'firebase/storage';
import { connectStorageEmulator, Storage } from '@angular/fire/storage';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  userSubject = new BehaviorSubject<User | null>(null);
  user$ = this.userSubject.asObservable();
  private phoneAuthProvider: PhoneAuthProvider;
  isRegistration: boolean;
  registrationData: UserAccount = { uid: null };

  constructor(
    public auth: Auth,
    private db: Firestore,
    private storage: Storage,
    public toasterService: ToasterService
  ) {
    this.isRegistration = false;

    if (!environment.production) {
      connectAuthEmulator(auth, 'http://localhost:9099');
      connectFirestoreEmulator(db, 'localhost', 8081);
      connectStorageEmulator(storage, 'localhost', 9199);
    }

    this.auth.useDeviceLanguage();
    this.phoneAuthProvider = new PhoneAuthProvider(auth);
    onAuthStateChanged(auth, user => {
      if (user) {
        // User is signed in, see docs for a list of available properties
        // https://firebase.google.com/docs/reference/js/firebase.User
        console.log('User signed in:', user);
        this.userSubject.next(user);
        // ...
      } else {
        // User is signed out
        // ...
        this.userSubject.next(null);
      }
    });
  }

  async downloadFile() {
    const docRef = doc(this.db, 'configs', 'prod');
    const docSnap = await getDoc(docRef);
    let configs;

    if (docSnap.exists()) {
      console.log('Document data:', docSnap.data());
      configs = docSnap.data();
    } else {
      // doc.data() will be undefined in this case
      console.log('No such document!');
    }
    const downloadFile = configs?.['document'] || 'dummy.pdf';
    return getDownloadURL(ref(this.storage, downloadFile))
      .then(url => {
        return url;
        // `url` is the download URL for 'images/stars.jpg'

        // This can be downloaded directly:
        // const xhr = new XMLHttpRequest();
        // xhr.responseType = 'blob';
        // xhr.onload = (event) => {
        //   const blob = xhr.response;
        // };
        // xhr.open('GET', url);
        // xhr.send();

        // Or inserted into an <img> element
        // const img = document.getElementById('myimg');
        // img.setAttribute('src', url);
      })
      .catch(error => {
        // Handle any errors
        return null;
      });
  }

  loginWithEmail(email: string, password: string) {
    return signInWithEmailAndPassword(this.auth, email, password);
  }

  async loginWithMobile(phoneNumber: string, appVerifier: ApplicationVerifier) {
    try {
      console.log('authService loginWithMobile try');
      // const verificationId = await provider.verifyPhoneNumber(phoneNumber, this.getRecaptchaVerifier());
      const verificationId = await this.phoneAuthProvider.verifyPhoneNumber(
        phoneNumber,
        appVerifier
      );

      return { verificationId };
    } catch (error) {
      console.log('loginWithMobile error', error);
      throw error;
    }
  }

  async verifyMobileOTP(verificationId: string, verificationCode: string) {
    try {
      this.toasterService.showLoader('Please wait...');

      const credential = PhoneAuthProvider.credential(
        verificationId,
        verificationCode
      );

      //Sign in with mobile
      const userCredential = await signInWithCredential(this.auth, credential);
      console.log('User signed in with mobile', userCredential);

      if (this.isRegistration) {
        const userData = this.registrationData!;
        userData.uid = userCredential?.user.uid;
        await updateProfile(userCredential.user, {
          displayName: userData.firstName + ' ' + userData.lastName,
        });
        const userDocRef = doc(this.db, `users/${userData.uid}`);
        await setDoc(userDocRef, userData);
      }
      this.toasterService.closeLoader();
      return;
    } catch (error) {
      this.toasterService.closeLoader();
      console.log('verifyMobileOTP error', error);
      this.toasterService.showToaster('Invalid OTP');
      throw error;
    }

    //Update user phone number
    //await updatePhoneNumber(this.auth.currentUser!,credential)

    //Link user with credential
    // linkWithCredential(auth.currentUser, credential)
    // .then((usercred) => {
    //   const user = usercred.user;
    //   console.log("Account linking success", user);
    // }).catch((error) => {
    //   console.log("Account linking error", error);
    // });

    // return this.auth.currentUser!.reload();
  }

  async anonymousLogin() {
    signInAnonymously(this.auth)
      .then(() => {
        // Signed in..
        console.log('Signed in anonymously');
      })
      .catch(error => {
        console.log('Anonymous login error:', error);
        const errorCode = error.code;
        const errorMessage = error.message;
        // ...
      });
  }

  async registerUserWithEmail(userData: UserAccount) {
    try {
      const methods = await fetchSignInMethodsForEmail(
        this.auth,
        userData.email!
      );
      const cred: EmailAuthCredential = EmailAuthProvider.credential(
        userData.email!,
        uuidv4()
      );
      if (methods.length == 0) {
        const userCred = await linkWithCredential(this.auth.currentUser!, cred);
      } else {
        await updateEmail(this.auth.currentUser!, userData.email!);
      }
      return true;
    } catch (error: any) {
      console.log('registerUserWithEmail error', error);
      this.toasterService.showToaster('Error: ' + error?.message);
      if (error.code == 'auth/email-already-in-use') {
        this.toasterService.showToaster('Email already taken');
      }
      return false;
    }
  }

  async loginWithGoogle() {
    // Sign in using a popup.
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(this.auth, provider);

    // The signed-in user info.
    const user = result.user;
    // This gives you a Facebook Access Token.
    const credential = FacebookAuthProvider.credentialFromResult(result);
    const token = credential!.accessToken;
    return token;
    // return signInWithPopup(new auth.GoogleAuthProvider());
  }

  async loginWithFacebook() {
    // Sign in using a popup.
    const provider = new FacebookAuthProvider();
    const result = await signInWithPopup(this.auth, provider);

    // The signed-in user info.
    const user = result.user;
    // This gives you a Facebook Access Token.
    const credential = FacebookAuthProvider.credentialFromResult(result);
    const token = credential!.accessToken;
    return token;
    // return signInWithPopup(this.auth, provider);
  }

  logout() {
    // this.user.next(null);
    return signOut(this.auth);
  }
}

import { Inject, Injectable, inject } from '@angular/core';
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
  sendPasswordResetEmail,
  updatePassword,
} from '@angular/fire/auth';
import { User } from '@angular/fire/auth';
import { FirebaseError, uuidv4 } from '@firebase/util';
import { BehaviorSubject } from 'rxjs';
import { UserAccount } from '../interfaces/userAccount';
import { ToasterService } from './toaster.service';
import { environment } from 'src/environments/environment';
import {
  collection,
  connectFirestoreEmulator,
  doc,
  documentId,
  Firestore,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from '@angular/fire/firestore';
import { getStorage, ref, getDownloadURL } from 'firebase/storage';
import { connectStorageEmulator, Storage } from '@angular/fire/storage';
import { Functions, httpsCallable } from '@angular/fire/functions';




@Injectable({
  providedIn: 'root',
})
export class AuthService {
  userSubject = new BehaviorSubject<User | null>(null);
  user$ = this.userSubject.asObservable();
  private phoneAuthProvider: PhoneAuthProvider;
  isRegistration: boolean;
  registrationData: UserAccount = { uid: null };
  functions: Functions = inject(Functions);
  private watchId: number | null = null;
  constructor(
    public auth: Auth,
    private db: Firestore,
    private storage: Storage,
    public toasterService: ToasterService,
  ) {
    this.isRegistration = false;

    // if (!environment.production) {
    //   connectAuthEmulator(auth, 'http://localhost:9099');
    //   connectFirestoreEmulator(db, 'localhost', 8081);
    //   connectStorageEmulator(storage, 'localhost', 9199);
    // }

    this.auth.useDeviceLanguage();
    this.phoneAuthProvider = new PhoneAuthProvider(auth);
    onAuthStateChanged(auth, user => {
      if (user) {
        // User is signed in, see docs for a list of available properties
        // https://firebase.google.com/docs/reference/js/firebase.User
        console.log('User signed in:', user);
        this.userSubject.next(user);
        // this.getAccountId();
        // // console.log(localStorage.getItem('AID'));
        // ...
      } else {
        // User is signed out
        // ...
        this.userSubject.next(null);
      }
    });
  }

  //TODO: Move to separate service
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

  //TODO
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

  async logout() {
    // await this.updateUserLoginStatus(false);
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      console.log('Stopped location tracking');
      this.watchId = null;
    }
    let userId: any = this.userSubject.getValue()?.uid;
    const userDocRef = doc(this.db, 'users', userId);
    await updateDoc(userDocRef, {
      isLogin: false,
    });
    // await this.getUserLocation(false,this.userSubject.getValue()?.uid);
    return signOut(this.auth);
  }



  async changePassword(newPassword: string) {
    try {
      const user = this.auth.currentUser; // currently logged in user
      console.log("user", user)
      if (user) {
        await updatePassword(user, newPassword);
        console.log("Password updated successfully!");
        return true;
      } else {
        throw new Error("No user is logged in");
      }
    } catch (error: any) {
      console.error("Error updating password:",);
      this.toasterService.showToasterWithAction(
        error.message,
        'Ok'
      );
      return false;
    }
  }


  async forgotPassword(email: string) {
    try {
      await sendPasswordResetEmail(this.auth, email);
      return true;
    } catch (error) {
      console.log("error", error);
      return false;
    }
  }

  //get AID
  async getAccountId() {
    const accountData: any[] = [];
    const dbUsers = collection(this.db, 'users');
    const q1 = query(dbUsers, where(documentId(), '==', this.userSubject.getValue()?.uid));
    // console.log('loginuser',this.userSubject.getValue()?.uid)
    const dbUsersDoc = await getDocs(q1);
    if (dbUsersDoc.empty) {
      return false;
    }
    else {

      const AID = dbUsersDoc.docs.map((doc) => doc.data()['AID']);
      localStorage.setItem('AID', AID.toString());
      const dbAccount = collection(this.db, 'accounts');
      const q2 = query(dbAccount, where(documentId(), '==', AID.toString()));
      const dbAccountDoc = await getDocs(q2);
      if (dbAccountDoc.empty) {
        return false;
      }
      else {
        const ExpiryDate = dbAccountDoc.docs.map((doc) => doc.data()['expiryDate']);
        const AccountuserID = dbAccountDoc.docs.map((doc) => doc.data()['userID']);
        localStorage.setItem('AccountuserID', AccountuserID.toString());
        localStorage.setItem('ExpiryDate', ExpiryDate.toString());
        dbAccountDoc.forEach(doc => {

          accountData.push({ id: doc.id, ...doc.data() });
        });
        return accountData;
        // dbAccountDoc.docs[0].data();
      }
    }
  }


  addUser(email: string) {
    try {
      const addUserCall = httpsCallable(this.functions, 'createAccount');
      return addUserCall({ AlreadyExistedUserEmail: email });
    }
    catch (e) {
      console.log('Error processing data', e);
      throw new Error('Error processing data');
    }
  }



  //  async getUserLocation(status: boolean,userId:any) {
  //   if (!navigator.geolocation) {
  //     console.error('Geolocation is not supported by this browser.');
  //     return;
  //   }
  //   if (!userId) {
  //     console.error('User ID is undefined');
  //     return;
  //   }
  //   // navigator.geolocation.getCurrentPosition(
  //   //   async (position) => {
  //   //     const latitude = position.coords.latitude;
  //   //     const longitude = position.coords.longitude;

  //   //     console.log("latitude",latitude);
  //   //     console.log("longitude",longitude);
  //   //     console.log("userId",userId);


  //   //     // Convert lat/lng to address
  //   //     const address = await this.reverseGeocode(latitude, longitude);
  //   //     console.log("address",address);

  //   //     // Update Firestore with isLogin, lat, lng, and address
  //   //     const userDocRef = doc(this.db, 'users', userId);
  //   //     await updateDoc(userDocRef, {
  //   //       isLogin: status,
  //   //       latitude,
  //   //       longitude,
  //   //       address,
  //   //     });

  //   //     console.log('Login status and location updated successfully!');
  //   //   },
  //   //   (error) => {
  //   //     console.error('Error getting location:', error);
  //   //   }
  //   // );

  // }


  async getUserLocation(status: boolean, userId: any) {
    if (!navigator.geolocation) {
      console.error('Geolocation is not supported by this browser.');
      return;
    }
    if (!userId) {
      console.error('User ID is undefined');
      return;
    }

    // Clear any existing geolocation watch to prevent duplicate tracking
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
    }

    this.watchId = navigator.geolocation.watchPosition(
      async (position) => {
        console.log('Location Updated:', position.coords.latitude, position.coords.longitude); // Debugging log

        const user = this.auth.currentUser;
        if (user) {
          const userDocRef = doc(this.db, 'users', userId);
          const latitude = position.coords.latitude;
          const longitude = position.coords.longitude;
          const address = await this.reverseGeocode(latitude, longitude);

          await updateDoc(userDocRef, {
            isLogin: status,
            latitude,
            longitude,
            address,
          });

          console.log('Firestore Updated for:', userId);
        }
      },
      (error) => {
        console.error('Error getting location:', error);
      },
      {
        enableHighAccuracy: true, // High accuracy mode (may use more battery)
        maximumAge: 5000, // No cached location older than 5 seconds
        timeout: 5000, // Fail if no update within 5 seconds
      }
    );
  }





  private async reverseGeocode(lat: number, lng: number): Promise<string> {
    try {
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=AIzaSyCJY1L404z8vX5BJIPggRtIZSn4Y4QhJtA&loading=async&libraries=places`
      );
      const data = await response.json();
      console.log("reverseGeocode", data);
      if (data.status === 'OK' && data.results.length > 0) {
        return data.results[0].formatted_address; // Get full address
      } else {
        console.error('No address found for location.');
        return 'Unknown location';
      }
    } catch (error) {
      console.error('Error in reverse geocoding:', error);
      return 'Unknown location';
    }
  }

  // getAddressFromCoordinates(latitude: number, longitude: number): Promise<string> {
  //   return new Promise((resolve, reject) => {
  //     const geocoder = new google.maps.Geocoder();
  //     const latlng = { lat: latitude, lng: longitude };

  //     geocoder.geocode({ location: latlng }, (results, status) => {
  //       if (status === 'OK') {
  //         if (results && results[0]) {
  //           const address = results[0].formatted_address;
  //           resolve(address); // Resolve the address
  //         } else {
  //           console.error('No results found');
  //           resolve('Address not found'); // Fallback address
  //         }
  //       } else {
  //         console.error('Geocoder failed due to:', status);
  //         reject(`Geocoder failed: ${status}`);
  //       }
  //     });
  //   });
  // }


  async updateUserLoginStatus(status: boolean) {
    const userId = this.userSubject.getValue()?.uid;
    if (!userId) {
      console.error('User ID is undefined');
      return;
    }
    const userDocRef = doc(collection(this.db, 'users'), userId);
    try {
      await updateDoc(userDocRef, { isLogin: status });
      console.log('User login status updated successfully');
    } catch (error) {
      console.error('Error updating user login status:', error);
    }
  }



}

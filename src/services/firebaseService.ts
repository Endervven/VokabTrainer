import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, Auth } from 'firebase/auth';
import { getFirestore, collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, where, getDoc } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const provider = new GoogleAuthProvider();

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const signInWithGoogle = async () => {
    return await signInWithPopup(auth, provider);
}

// Manual Parser
export const parseQuizletText = (text: string) => {
    const lines = text.split('\n');
    const vocab: { term: string; definition: string }[] = [];
    lines.forEach(line => {
        let parts = line.split('\t');
        if (parts.length < 2) {
            parts = line.split(',');
        }
        
        if (parts.length >= 2) {
            const term = parts[0].trim();
            const definition = parts.slice(1).join(', ').trim();
            if (term && definition) {
                vocab.push({ term, definition });
            }
        }
    });
    return vocab;
};

// CRUD operations for sets
export const addVocabularySet = async (userId: string, title: string, description: string) => {
  try {
    return await addDoc(collection(db, 'sets'), { userId, title, description });
  } catch (e) {
    handleFirestoreError(e, OperationType.CREATE, 'sets');
  }
};

export const getVocabularySets = async (userId: string) => {
  try {
    const q = query(collection(db, 'sets'), where('userId', '==', userId));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
 } catch (e) {
    handleFirestoreError(e, OperationType.LIST, 'sets');
 }
};

// CRUD operations for terms within a set
export const addTerm = async (setId: string, term: string, definition: string) => {
  try {
    return await addDoc(collection(db, `sets/${setId}/terms`), { 
        term, 
        definition, 
        srsData: { nextReview: new Date(), interval: 1, easeFactor: 2.5 } 
    });
  } catch (e) {
    handleFirestoreError(e, OperationType.CREATE, `sets/${setId}/terms`);
  }
};

export const getTerms = async (setId: string) => {
  try {
    const querySnapshot = await getDocs(collection(db, `sets/${setId}/terms`));
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (e) {
    handleFirestoreError(e, OperationType.LIST, `sets/${setId}/terms`);
  }
};

export const renameVocabularySet = async (setId: string, title: string) => {
    try {
        await updateDoc(doc(db, 'sets', setId), { title });
    } catch (e) {
        handleFirestoreError(e, OperationType.UPDATE, `sets/${setId}`);
    }
};

export const deleteVocabularySet = async (setId: string) => {
  try {
    await deleteDoc(doc(db, 'sets', setId));
  } catch (e) {
    handleFirestoreError(e, OperationType.DELETE, `sets/${setId}`);
  }
};

export const editTerm = async (setId: string, termId: string, term: string, definition: string) => {
    try {
        await updateDoc(doc(db, `sets/${setId}/terms/${termId}`), { term, definition });
    } catch (e) {
        handleFirestoreError(e, OperationType.UPDATE, `sets/${setId}/terms/${termId}`);
    }
};

export const deleteTerm = async (setId: string, termId: string) => {
  try {
    await deleteDoc(doc(db, `sets/${setId}/terms/${termId}`));
  } catch (e) {
    handleFirestoreError(e, OperationType.DELETE, `sets/${setId}/terms/${termId}`);
  }
};


// AI Study Plan
export const getPersonalizedStudyPlan = async (userId: string, sets: any[]) => {
    // Collect all terms
    const allTerms = [];
    for (const s of sets) {
        const terms = await getTerms(s.id);
        allTerms.push(...terms.map((t: any) => ({ ...t, setId: s.id, setName: s.title })));
    }
    return allTerms;
};

// SRS Update
export const updateTermStatus = async (setId: string, termId: string, quality: number) => {
  try {
    const docRef = doc(db, `sets/${setId}/terms/${termId}`);
    const docSnap = await getDoc(docRef);
    const data = docSnap.data();
    const srsData = data?.srsData || { interval: 0, easeFactor: 2.5, repetitions: 0 };

    let { interval, easeFactor, repetitions } = srsData;

    if (quality >= 3) {
        if (repetitions === 0) {
            interval = 1;
        } else if (repetitions === 1) {
            interval = 6;
        } else {
            interval = Math.round(interval * easeFactor);
        }
        repetitions++;
        easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    } else {
        repetitions = 0;
        interval = 1;
    }

    if (easeFactor < 1.3) easeFactor = 1.3;

    await updateDoc(docRef, { 
      'srsData.lastReviewed': new Date(),
      'srsData.interval': interval,
      'srsData.easeFactor': easeFactor,
      'srsData.repetitions': repetitions,
      'srsData.nextReview': new Date(Date.now() + interval * 86400000),
      'srsData.isKnown': quality >= 3
    });
  } catch (e) {
    handleFirestoreError(e, OperationType.UPDATE, `sets/${setId}/terms/${termId}`);
  }
};


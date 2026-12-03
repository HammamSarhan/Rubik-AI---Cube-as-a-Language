import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from '../firebase/client'

export async function listArtworks(uid) {
  const snapshot = await getDocs(
    query(collection(db, 'users', uid, 'artworks'), orderBy('createdAt', 'desc')),
  )
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
}

export async function saveArtwork(uid, artwork) {
  const estimatedBytes = Math.ceil(artwork.imageBase64.length * 0.75)
  if (estimatedBytes > 700_000)
    throw new Error(
      'This image is too large for Firestore. Save a smaller render (under ~700 KB) and try again.',
    )
  return addDoc(collection(db, 'users', uid, 'artworks'), {
    ...artwork,
    createdAt: serverTimestamp(),
    userId: uid,
  })
}

export const removeArtwork = (uid, artworkId) =>
  deleteDoc(doc(db, 'users', uid, 'artworks', artworkId))

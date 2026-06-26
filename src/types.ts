export interface LocalUser {
  uid: string;
  displayName: string;
  photoURL: string;
}

export interface Photo {
  id: string;
  url: string;
  title: string;
  description: string;
  time: string; // The user-added time tag
  location: string; // The user-added location tag
  createdAt: number;
  uploadedBy: string;
  uploadedByName: string;
  uploadedByAvatar: string;
}

export interface Comment {
  id: string;
  photoId: string;
  text: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  createdAt: number;
}

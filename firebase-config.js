import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { getFirestore, doc, setDoc, getDoc, updateDoc, arrayUnion, arrayRemove, collection, getDocs, writeBatch } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

const firebaseConfig = {
    apiKey: "AIzaSyD4iE40l77b-JS_wk95TrX6Alef1i_OV9A",
    authDomain: "carbon-servicesv2.firebaseapp.com",
    projectId: "carbon-servicesv2",
    storageBucket: "carbon-servicesv2.firebasestorage.app",
    messagingSenderId: "212602616309",
    appId: "1:212602616309:web:30dff0ba97bffc0c0908bc",
    measurementId: "G-SY09716FRE"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

let currentUser = null;
let authStateCallbacks = [];

onAuthStateChanged(auth, (user) => {
    currentUser = user;
    authStateCallbacks.forEach(callback => callback(user));
});

export const authService = {
    async signIn(email, password) {
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            return { success: true, user: userCredential.user };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    async signUp(email, password) {
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            await setDoc(doc(db, 'users', userCredential.user.uid), {
                email: userCredential.user.email,
                favoriteGames: [],
                pinnedGames: [],
                recentlyPlayedGames: [],
                gameRatings: {},
                gameLikes: {},
                friends: [],
                friendRequests: [],
                sentRequests: [],
                isPublicProfile: false,
                currentlyPlaying: null,
                lastActive: new Date(),
                createdAt: new Date()
            });
            return { success: true, user: userCredential.user };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    async signInWithGoogle() {
        try {
            const result = await signInWithPopup(auth, googleProvider);
            const user = result.user;
            
            const userDocRef = doc(db, 'users', user.uid);
            const userDoc = await getDoc(userDocRef);
            
            if (!userDoc.exists()) {
                await setDoc(userDocRef, {
                    email: user.email,
                    displayName: user.displayName,
                    photoURL: user.photoURL,
                    favoriteGames: [],
                    pinnedGames: [],
                    recentlyPlayedGames: [],
                    gameRatings: {},
                    gameLikes: {},
                    friends: [],
                    friendRequests: [],
                    sentRequests: [],
                    isPublicProfile: false,
                    currentlyPlaying: null,
                    lastActive: new Date(),
                    createdAt: new Date()
                });
            }
            
            return { success: true, user: user };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    async signOut() {
        try {
            await signOut(auth);
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    getCurrentUser() {
        return currentUser;
    },

    isSignedIn() {
        return currentUser !== null;
    },

    onAuthStateChange(callback) {
        authStateCallbacks.push(callback);
        callback(currentUser);
    },

    removeAuthStateListener(callback) {
        const index = authStateCallbacks.indexOf(callback);
        if (index > -1) {
            authStateCallbacks.splice(index, 1);
        }
    }
};

export const userDataService = {
    async getFavoriteGames() {
        if (!currentUser) return [];
        try {
            const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
            if (userDoc.exists()) {
                return userDoc.data().favoriteGames || [];
            }
            return [];
        } catch (error) {
            console.error('Error getting favorite games:', error);
            return [];
        }
    },

    async getPinnedGames() {
        if (!currentUser) return [];
        try {
            const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
            if (userDoc.exists()) {
                return userDoc.data().pinnedGames || [];
            }
            return [];
        } catch (error) {
            console.error('Error getting pinned games:', error);
            return [];
        }
    },

    async getRecentlyPlayedGames() {
        if (!currentUser) {
            const localRecent = JSON.parse(localStorage.getItem('recentlyPlayedGames') || '[]');
            return localRecent.slice(0, 10);
        }
        try {
            const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
            if (userDoc.exists()) {
                return userDoc.data().recentlyPlayedGames || [];
            }
            return [];
        } catch (error) {
            console.error('Error getting recently played games:', error);
            return [];
        }
    },

    async addToFavorites(game) {
        if (!currentUser) throw new Error('User not authenticated');
        try {
            await updateDoc(doc(db, 'users', currentUser.uid), {
                favoriteGames: arrayUnion(game)
            });
            return true;
        } catch (error) {
            console.error('Error adding to favorites:', error);
            return false;
        }
    },

    async removeFromFavorites(game) {
        if (!currentUser) throw new Error('User not authenticated');
        try {
            await updateDoc(doc(db, 'users', currentUser.uid), {
                favoriteGames: arrayRemove(game)
            });
            return true;
        } catch (error) {
            console.error('Error removing from favorites:', error);
            return false;
        }
    },

    async addToPinned(game) {
        if (!currentUser) throw new Error('User not authenticated');
        try {
            await updateDoc(doc(db, 'users', currentUser.uid), {
                pinnedGames: arrayUnion(game)
            });
            return true;
        } catch (error) {
            console.error('Error adding to pinned:', error);
            return false;
        }
    },

    async removeFromPinned(game) {
        if (!currentUser) throw new Error('User not authenticated');
        try {
            await updateDoc(doc(db, 'users', currentUser.uid), {
                pinnedGames: arrayRemove(game)
            });
            return true;
        } catch (error) {
            console.error('Error removing from pinned:', error);
            return false;
        }
    },

    async addToRecentlyPlayed(game) {
        const gameWithTimestamp = {
            ...game,
            playedAt: new Date().toISOString(),
            playCount: 1
        };

        if (!currentUser) {
            let localRecent = JSON.parse(localStorage.getItem('recentlyPlayedGames') || '[]');
            const existingIndex = localRecent.findIndex(g => g.id === game.id);
            
            if (existingIndex !== -1) {
                localRecent[existingIndex] = {
                    ...localRecent[existingIndex],
                    playedAt: gameWithTimestamp.playedAt,
                    playCount: (localRecent[existingIndex].playCount || 0) + 1
                };
            } else {
                localRecent.unshift(gameWithTimestamp);
            }
            
            localRecent = localRecent.slice(0, 20);
            localStorage.setItem('recentlyPlayedGames', JSON.stringify(localRecent));
            return;
        }

        try {
            const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
            let recentGames = [];
            
            if (userDoc.exists()) {
                recentGames = userDoc.data().recentlyPlayedGames || [];
            }
            
            const existingIndex = recentGames.findIndex(g => g.id === game.id);
            
            if (existingIndex !== -1) {
                recentGames[existingIndex] = {
                    ...recentGames[existingIndex],
                    playedAt: gameWithTimestamp.playedAt,
                    playCount: (recentGames[existingIndex].playCount || 0) + 1
                };
            } else {
                recentGames.unshift(gameWithTimestamp);
            }
            
            recentGames = recentGames.slice(0, 20);
            
            await updateDoc(doc(db, 'users', currentUser.uid), {
                recentlyPlayedGames: recentGames
            });
        } catch (error) {
            console.error('Error adding to recently played:', error);
        }
    },

    async syncLocalData() {
        if (!currentUser) return;
        
        try {
            const localFavorites = JSON.parse(localStorage.getItem('favoriteGames') || '[]');
            const localPinned = JSON.parse(localStorage.getItem('pinnedGames') || '[]');
            const localRecent = JSON.parse(localStorage.getItem('recentlyPlayedGames') || '[]');
            
            if (localFavorites.length > 0 || localPinned.length > 0 || localRecent.length > 0) {
                const dataToSync = {};
                if (localFavorites.length > 0) dataToSync.favoriteGames = localFavorites;
                if (localPinned.length > 0) dataToSync.pinnedGames = localPinned;
                if (localRecent.length > 0) dataToSync.recentlyPlayedGames = localRecent;
                
                await setDoc(doc(db, 'users', currentUser.uid), dataToSync, { merge: true });
                
                localStorage.removeItem('favoriteGames');
                localStorage.removeItem('pinnedGames');
                localStorage.removeItem('recentlyPlayedGames');
            }
        } catch (error) {
            console.error('Error syncing local data:', error);
        }
    }
};

export const ratingService = {
    async getRatings() {
        if (!currentUser) {
            throw new Error('Authentication required');
        }
        try {
            const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
            if (userDoc.exists()) {
                return userDoc.data().gameRatings || {};
            }
            return {};
        } catch (error) {
            console.error('Error getting ratings:', error);
            throw error;
        }
    },

    async setRating(gameId, rating) {
        if (!currentUser) {
            throw new Error('Authentication required');
        }
        try {
            const ratings = await this.getRatings();
            ratings[gameId] = rating;
            await updateDoc(doc(db, 'users', currentUser.uid), {
                gameRatings: ratings
            });
            return true;
        } catch (error) {
            console.error('Error setting rating:', error);
            throw error;
        }
    },

    isAuthenticated() {
        return currentUser !== null;
    }
};

export const likeService = {
    async getLikes() {
        if (!currentUser) {
            throw new Error('Authentication required');
        }
        try {
            const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
            if (userDoc.exists()) {
                return userDoc.data().gameLikes || {};
            }
            return {};
        } catch (error) {
            console.error('Error getting likes:', error);
            throw error;
        }
    },

    async setLike(gameId, isLiked) {
        if (!currentUser) {
            throw new Error('Authentication required');
        }
        try {
            const likes = await this.getLikes();
            if (isLiked) {
                likes[gameId] = 'like';
            } else {
                likes[gameId] = 'dislike';
            }
            await updateDoc(doc(db, 'users', currentUser.uid), {
                gameLikes: likes
            });
            return true;
        } catch (error) {
            console.error('Error setting like:', error);
            throw error;
        }
    },

    async removeLike(gameId) {
        if (!currentUser) {
            throw new Error('Authentication required');
        }
        try {
            const likes = await this.getLikes();
            delete likes[gameId];
            await updateDoc(doc(db, 'users', currentUser.uid), {
                gameLikes: likes
            });
            return true;
        } catch (error) {
            console.error('Error removing like:', error);
            throw error;
        }
    },

    async getGameStats(gameId) {
        try {
            const statsDoc = await getDoc(doc(db, 'gameStats', gameId.toString()));
            if (statsDoc.exists()) {
                const data = statsDoc.data();
                return {
                    likes: data.likes || 0,
                    dislikes: data.dislikes || 0,
                    totalVotes: (data.likes || 0) + (data.dislikes || 0)
                };
            }
            return { likes: 0, dislikes: 0, totalVotes: 0 };
        } catch (error) {
            console.error('Error getting game stats:', error);
            return { likes: 0, dislikes: 0, totalVotes: 0 };
        }
    },

    async updateGameStats(gameId, oldVote, newVote) {
        try {
            const statsRef = doc(db, 'gameStats', gameId.toString());
            const statsDoc = await getDoc(statsRef);
            
            let likes = 0;
            let dislikes = 0;
            
            if (statsDoc.exists()) {
                const data = statsDoc.data();
                likes = data.likes || 0;
                dislikes = data.dislikes || 0;
            }

            if (oldVote === 'like') likes--;
            if (oldVote === 'dislike') dislikes--;
            if (newVote === 'like') likes++;
            if (newVote === 'dislike') dislikes++;

            likes = Math.max(0, likes);
            dislikes = Math.max(0, dislikes);

            await setDoc(statsRef, { likes, dislikes }, { merge: true });
            return { likes, dislikes, totalVotes: likes + dislikes };
        } catch (error) {
            console.error('Error updating game stats:', error);
            throw error;
        }
    },

    isAuthenticated() {
        return currentUser !== null;
    }
};

export const friendsService = {
    async searchUsers(query) {
        if (!currentUser) throw new Error('Authentication required');
        
        try {
            const usersRef = collection(db, 'users');
            const usersSnapshot = await getDocs(usersRef);
            
            const results = [];
            usersSnapshot.forEach(doc => {
                const userData = doc.data();
                if (doc.id !== currentUser.uid && 
                    userData.isPublicProfile &&
                    (userData.email?.toLowerCase().includes(query.toLowerCase()) ||
                     userData.displayName?.toLowerCase().includes(query.toLowerCase()))) {
                    results.push({
                        id: doc.id,
                        email: userData.email,
                        displayName: userData.displayName,
                        photoURL: userData.photoURL,
                        currentlyPlaying: userData.currentlyPlaying,
                        lastActive: userData.lastActive
                    });
                }
            });
            
            return results.slice(0, 10); // Limit to 10 results
        } catch (error) {
            console.error('Error searching users:', error);
            throw error;
        }
    },

    async sendFriendRequest(friendId) {
        if (!currentUser) throw new Error('Authentication required');
        
        try {
            const batch = writeBatch(db);
            
            const currentUserRef = doc(db, 'users', currentUser.uid);
            batch.update(currentUserRef, {
                sentRequests: arrayUnion(friendId)
            });
            
            const friendRef = doc(db, 'users', friendId);
            batch.update(friendRef, {
                friendRequests: arrayUnion(currentUser.uid)
            });
            
            await batch.commit();
            return true;
        } catch (error) {
            console.error('Error sending friend request:', error);
            throw error;
        }
    },

    async acceptFriendRequest(friendId) {
        if (!currentUser) throw new Error('Authentication required');
        
        try {
            const batch = writeBatch(db);
            
            const currentUserRef = doc(db, 'users', currentUser.uid);
            batch.update(currentUserRef, {
                friends: arrayUnion(friendId),
                friendRequests: arrayRemove(friendId)
            });
            
            const friendRef = doc(db, 'users', friendId);
            batch.update(friendRef, {
                friends: arrayUnion(currentUser.uid),
                sentRequests: arrayRemove(currentUser.uid)
            });
            
            await batch.commit();
            return true;
        } catch (error) {
            console.error('Error accepting friend request:', error);
            throw error;
        }
    },

    async rejectFriendRequest(friendId) {
        if (!currentUser) throw new Error('Authentication required');
        
        try {
            const batch = writeBatch(db);
            
            const currentUserRef = doc(db, 'users', currentUser.uid);
            batch.update(currentUserRef, {
                friendRequests: arrayRemove(friendId)
            });
            
            const friendRef = doc(db, 'users', friendId);
            batch.update(friendRef, {
                sentRequests: arrayRemove(currentUser.uid)
            });
            
            await batch.commit();
            return true;
        } catch (error) {
            console.error('Error rejecting friend request:', error);
            throw error;
        }
    },

    async removeFriend(friendId) {
        if (!currentUser) throw new Error('Authentication required');
        
        try {
            const batch = writeBatch(db);
            
            const currentUserRef = doc(db, 'users', currentUser.uid);
            batch.update(currentUserRef, {
                friends: arrayRemove(friendId)
            });
            
            const friendRef = doc(db, 'users', friendId);
            batch.update(friendRef, {
                friends: arrayRemove(currentUser.uid)
            });
            
            await batch.commit();
            return true;
        } catch (error) {
            console.error('Error removing friend:', error);
            throw error;
        }
    },

    async getFriends() {
        if (!currentUser) throw new Error('Authentication required');
        
        try {
            const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
            if (!userDoc.exists()) return [];
            
            const friendIds = userDoc.data().friends || [];
            if (friendIds.length === 0) return [];
            
            const friends = [];
            for (const friendId of friendIds) {
                const friendDoc = await getDoc(doc(db, 'users', friendId));
                if (friendDoc.exists()) {
                    const friendData = friendDoc.data();
                    friends.push({
                        id: friendId,
                        email: friendData.email,
                        displayName: friendData.displayName,
                        photoURL: friendData.photoURL,
                        currentlyPlaying: friendData.currentlyPlaying,
                        lastActive: friendData.lastActive,
                        isOnline: this.isUserOnline(friendData.lastActive)
                    });
                }
            }
            
            return friends;
        } catch (error) {
            console.error('Error getting friends:', error);
            throw error;
        }
    },

    async getFriendRequests() {
        if (!currentUser) throw new Error('Authentication required');
        
        try {
            const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
            if (!userDoc.exists()) return [];
            
            const requestIds = userDoc.data().friendRequests || [];
            if (requestIds.length === 0) return [];
            
            const requests = [];
            for (const requestId of requestIds) {
                const requestDoc = await getDoc(doc(db, 'users', requestId));
                if (requestDoc.exists()) {
                    const requestData = requestDoc.data();
                    requests.push({
                        id: requestId,
                        email: requestData.email,
                        displayName: requestData.displayName,
                        photoURL: requestData.photoURL,
                        lastActive: requestData.lastActive
                    });
                }
            }
            
            return requests;
        } catch (error) {
            console.error('Error getting friend requests:', error);
            throw error;
        }
    },

    async getSentRequests() {
        if (!currentUser) throw new Error('Authentication required');
        
        try {
            const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
            if (!userDoc.exists()) return [];
            
            const sentIds = userDoc.data().sentRequests || [];
            if (sentIds.length === 0) return [];
            
            const sent = [];
            for (const sentId of sentIds) {
                const sentDoc = await getDoc(doc(db, 'users', sentId));
                if (sentDoc.exists()) {
                    const sentData = sentDoc.data();
                    sent.push({
                        id: sentId,
                        email: sentData.email,
                        displayName: sentData.displayName,
                        photoURL: sentData.photoURL,
                        lastActive: sentData.lastActive
                    });
                }
            }
            
            return sent;
        } catch (error) {
            console.error('Error getting sent requests:', error);
            throw error;
        }
    },

    async updateCurrentlyPlaying(gameData) {
        if (!currentUser) return;
        
        try {
            await updateDoc(doc(db, 'users', currentUser.uid), {
                currentlyPlaying: gameData,
                lastActive: new Date()
            });
        } catch (error) {
            console.error('Error updating currently playing:', error);
        }
    },

    async updatePublicProfile(isPublic) {
        if (!currentUser) throw new Error('Authentication required');
        
        try {
            await updateDoc(doc(db, 'users', currentUser.uid), {
                isPublicProfile: isPublic
            });
            return true;
        } catch (error) {
            console.error('Error updating public profile:', error);
            throw error;
        }
    },

    async getPublicProfile(userId) {
        try {
            const userDoc = await getDoc(doc(db, 'users', userId));
            if (!userDoc.exists() || !userDoc.data().isPublicProfile) {
                return null;
            }
            
            const userData = userDoc.data();
            return {
                id: userId,
                displayName: userData.displayName,
                photoURL: userData.photoURL,
                favoriteGames: userData.favoriteGames || [],
                recentlyPlayedGames: userData.recentlyPlayedGames || [],
                currentlyPlaying: userData.currentlyPlaying,
                lastActive: userData.lastActive,
                isOnline: this.isUserOnline(userData.lastActive),
                gameRatings: Object.keys(userData.gameRatings || {}).length,
                totalGamesPlayed: userData.recentlyPlayedGames?.length || 0
            };
        } catch (error) {
            console.error('Error getting public profile:', error);
            throw error;
        }
    },

    isUserOnline(lastActive) {
        if (!lastActive) return false;
        const now = new Date();
        const lastActiveDate = lastActive.toDate ? lastActive.toDate() : new Date(lastActive);
        const diffInMinutes = (now - lastActiveDate) / (1000 * 60);
        return diffInMinutes < 5; // Consider online if active within 5 minutes
    },

    isAuthenticated() {
        return currentUser !== null;
    }
};

export { auth, db };

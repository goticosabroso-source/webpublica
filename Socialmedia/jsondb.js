const fs = require('fs');
const path = require('path');

class JSONDB {
    constructor(filename) {
        this.filepath = path.join(__dirname, filename);
        if (!fs.existsSync(this.filepath)) {
            fs.writeFileSync(this.filepath, JSON.stringify({ users: [], posts: [], comments: [] }));
        }
    }

    read() {
        const data = fs.readFileSync(this.filepath, 'utf8');
        return JSON.parse(data);
    }

    write(data) {
        fs.writeFileSync(this.filepath, JSON.stringify(data, null, 2));
    }

    async getUsers() {
        return this.read().users;
    }

    async addUser(user) {
        const data = this.read();
        data.users.push(user);
        this.write(data);
        return user;
    }

    async updateUser(id, updates) {
        const data = this.read();
        const index = data.users.findIndex(u => u.id == id);
        if (index !== -1) {
            data.users[index] = { ...data.users[index], ...updates };
            this.write(data);
        }
    }

    async getPosts() {
        return this.read().posts;
    }

    async addPost(post) {
        const data = this.read();
        data.posts.unshift(post);
        this.write(data);
        return post;
    }

    async likePost(postId, userId) {
        const data = this.read();
        const post = data.posts.find(p => p.id == postId);
        const uid = Number(userId);
        if (post) {
            if (!post.likedBy) post.likedBy = [];
            
            // Re-ensure all stored IDs are Numbers for consistent comparison
            post.likedBy = post.likedBy.map(id => Number(id));
            
            const index = post.likedBy.indexOf(uid);
            if (index === -1) {
                // Like
                post.likedBy.push(uid);
            } else {
                // Unlike (Toggle off)
                post.likedBy.splice(index, 1);
            }
            
            post.likes = post.likedBy.length;
            this.write(data);
        }
    }
}

module.exports = JSONDB;

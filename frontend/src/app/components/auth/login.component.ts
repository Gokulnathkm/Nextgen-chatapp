import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms'; // Import ReactiveFormsModule
import { Router, RouterLink } from '@angular/router'; // Import RouterLink
import { CommonModule } from '@angular/common'; // Import CommonModule
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';

@Component({
    selector: 'app-login',
    standalone: true, // <-- ADD THIS
    imports: [
        CommonModule, // For *ngIf, *ngFor, ngClass
        ReactiveFormsModule, // For formGroup, formControlName
        RouterLink // For routerLink
    ], // <-- ADD THIS
    templateUrl: './login.component.html',
})
export class LoginComponent implements OnInit {
    // ... rest of the class code remains the same ...
    loginForm: FormGroup;
    loading = false;

    constructor(
        private fb: FormBuilder,
        private authService: AuthService,
        private router: Router,
        private notificationService: NotificationService
    ) {
        this.loginForm = this.fb.group({
            email: ['', [Validators.required, Validators.email]],
            password: ['', [Validators.required]]
        });
    }

    ngOnInit(): void {
        if (this.authService.isLoggedIn()) {
            this.router.navigate(['/chat']);
        }
    }

    get f() { return this.loginForm.controls; }

    onSubmit(): void {
        if (this.loginForm.invalid) {
            this.notificationService.showError('Please fill in all required fields correctly.');
            return;
        }

        this.loading = true;
        this.authService.login(this.f['email'].value, this.f['password'].value)
            .subscribe({
                next: (response) => {
                    this.notificationService.showSuccess('Login successful!');
                    this.router.navigate(['/chat']);
                },
                error: (err) => {
                    this.loading = false;
                    const errorMessage = err.error?.message || 'Login failed. Please check your credentials.';
                    this.notificationService.showError(errorMessage);
                    console.error('Login error:', err);
                }
            });
    }
}
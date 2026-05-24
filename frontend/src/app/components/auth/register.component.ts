// register.component.ts
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { Router, RouterLink } from '@angular/router'; // Import RouterLink
import { CommonModule } from '@angular/common'; // Import CommonModule

@Component({
    selector: 'app-register',
    standalone: true, // <-- ADD THIS
        imports: [
            CommonModule, // For *ngIf, *ngFor, ngClass
            ReactiveFormsModule, // For formGroup, formControlName
            RouterLink // For routerLink
        ], // <-- ADD THIS
    templateUrl: './register.component.html',
})

export class RegisterComponent implements OnInit {
    registerForm: FormGroup;
    loading = false;

    constructor(
        private fb: FormBuilder,
        private authService: AuthService,
        private router: Router,
        private notificationService: NotificationService
    ) {
        this.registerForm = this.fb.group({
            username: ['', [Validators.required, Validators.minLength(3)]],
            email: ['', [Validators.required, Validators.email]],
            password: ['', [
                Validators.required,
                Validators.minLength(6),
                Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9\s]).{6,}$/) // At least one uppercase, one lowercase, one number, one special character
            ]],
            confirmPassword: ['', Validators.required]
        }, { validator: this.passwordMatchValidator });
    }

    ngOnInit(): void {
        if (this.authService.isLoggedIn()) {
            this.router.navigate(['/chat']);
        }
    }

    passwordMatchValidator(form: FormGroup) {
        return form.get('password')?.value === form.get('confirmPassword')?.value
            ? null : { 'mismatch': true };
    }

    get f() { return this.registerForm.controls; }

    onSubmit(): void {
        if (this.registerForm.invalid) {
            this.notificationService.showError('Please fill in all required fields correctly and ensure passwords match.');
            return;
        }

        this.loading = true;
        this.authService.register(this.f['username'].value, this.f['email'].value, this.f['password'].value)
            .subscribe({
                next: (response) => {
                    this.notificationService.showSuccess('Registration successful! Please log in.');
                    this.router.navigate(['/login']);
                },
                error: (err) => {
                    this.loading = false;
                    const errorMessage = err.error?.message || 'Registration failed. Please try again.';
                    this.notificationService.showError(errorMessage);
                    console.error('Registration error:', err);
                }
            });
    }
}